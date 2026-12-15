/**
 * File-backed layered memory store for the DSH layered memory plugin.
 *
 * Layout under the base directory (defaults to $DSH_HOME/memory):
 *   global.json            { version, updatedAt, entries: MemoryEntry[] }
 *   projects/<hash>.json   { version, project, updatedAt, entries: MemoryEntry[] }
 *
 * MemoryEntry = { id, title, content, tags, createdAt, updatedAt }.
 *
 * Saves and deletes are serialized through one in-process queue and written
 * atomically (temporary file + rename). Reads are synchronous so the
 * prompt-index renderer can run from a system-prompt section callback.
 */
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const STORE_VERSION = 1;

export const LIMITS = Object.freeze({
  title: 120,
  content: 8000,
  tags: 20,
  tag: 40,
  entries: 500,
  indexEntries: 20,
  indexChars: 12000,
  excerpt: 120,
  searchResults: 10,
  requestBody: 128 * 1024,
});

export class MemoryError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'MemoryError';
    this.code = code;
    this.status = status;
  }
}

export function defaultMemoryDir() {
  const home = process.env.DSH_HOME && process.env.DSH_HOME.trim() !== ''
    ? process.env.DSH_HOME
    : path.join(os.homedir(), '.dsh');
  return path.join(home, 'memory');
}

export function normalizeProjectKey(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new MemoryError('invalid_project', 'A project path is required.');
  }
  let resolved = path.resolve(raw.trim());
  const root = path.parse(resolved).root;
  while (resolved.length > root.length && (resolved.endsWith(path.sep) || resolved.endsWith('/'))) {
    resolved = resolved.slice(0, -1);
  }
  if (process.platform === 'win32') resolved = resolved.toLowerCase();
  return resolved;
}

function projectFileId(projectKey) {
  return createHash('sha256').update(projectKey, 'utf8').digest('hex').slice(0, 24);
}

function codePointLength(value) {
  return Array.from(value).length;
}

function normalizeSingleLine(value, field, max) {
  if (typeof value !== 'string') throw new MemoryError('invalid_input', `${field} must be a string.`);
  const text = value.replace(/\s+/g, ' ').trim();
  if (text === '') throw new MemoryError('invalid_input', `${field} must not be empty.`);
  if (codePointLength(text) > max) throw new MemoryError('invalid_input', `${field} must be at most ${max} characters.`);
  return text;
}

function normalizeTags(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new MemoryError('invalid_input', 'tags must be an array of strings.');
  const seen = new Set();
  const tags = [];
  for (const raw of value) {
    if (typeof raw !== 'string') throw new MemoryError('invalid_input', 'Each tag must be a string.');
    const tag = raw.replace(/\s+/g, ' ').trim();
    if (tag === '') continue;
    if (codePointLength(tag) > LIMITS.tag) throw new MemoryError('invalid_input', `Each tag must be at most ${LIMITS.tag} characters.`);
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  if (tags.length > LIMITS.tags) throw new MemoryError('invalid_input', `At most ${LIMITS.tags} tags are allowed.`);
  return tags;
}

function validateInput(input) {
  if (input === null || typeof input !== 'object') throw new MemoryError('invalid_input', 'Memory input must be an object.');
  const title = normalizeSingleLine(input.title, 'title', LIMITS.title);
  if (typeof input.content !== 'string') throw new MemoryError('invalid_input', 'content must be a string.');
  const content = input.content.trim();
  if (content === '') throw new MemoryError('invalid_input', 'content must not be empty.');
  if (codePointLength(content) > LIMITS.content) throw new MemoryError('invalid_input', `content must be at most ${LIMITS.content} characters.`);
  const tags = normalizeTags(input.tags);
  let id;
  if (input.id !== undefined) {
    if (typeof input.id !== 'string' || input.id.trim() === '') throw new MemoryError('invalid_input', 'id must be a non-empty string.');
    id = input.id.trim();
    if (id.length > 80) throw new MemoryError('invalid_input', 'id must be at most 80 characters.');
  }
  return { id, title, content, tags };
}

function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    const au = String(a.updatedAt ?? '');
    const bu = String(b.updatedAt ?? '');
    if (au !== bu) return au < bu ? 1 : -1;
    return String(a.id).localeCompare(String(b.id));
  });
}

export function createMemoryStore(options = {}) {
  const baseDir = path.resolve(options.baseDir ?? defaultMemoryDir());
  const maxEntries = Number.isInteger(options.maxEntries) && options.maxEntries > 0
    ? options.maxEntries
    : LIMITS.entries;
  const globalFile = path.join(baseDir, 'global.json');
  const projectsDir = path.join(baseDir, 'projects');

  let queue = Promise.resolve();

  function enqueue(task) {
    const run = queue.then(() => task());
    queue = run.then(() => undefined, () => undefined);
    return run;
  }

  function targetFor(scope, projectKey) {
    if (scope === 'global') return { scope: 'global', file: globalFile };
    if (scope === 'project') {
      const key = normalizeProjectKey(projectKey);
      return { scope: 'project', projectKey: key, file: path.join(projectsDir, `${projectFileId(key)}.json`) };
    }
    throw new MemoryError('invalid_scope', "scope must be 'global' or 'project'.");
  }

  function readDoc(target) {
    let raw;
    try {
      raw = fs.readFileSync(target.file, 'utf8');
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        return target.projectKey === undefined
          ? { version: STORE_VERSION, updatedAt: '', entries: [] }
          : { version: STORE_VERSION, project: target.projectKey, updatedAt: '', entries: [] };
      }
      throw new MemoryError('store_read_failed', 'Could not read the memory store.', 500);
    }
    let doc;
    try {
      doc = JSON.parse(raw);
    } catch {
      throw new MemoryError('store_corrupt', 'The memory store file is not valid JSON.', 500);
    }
    if (doc === null || typeof doc !== 'object' || !Array.isArray(doc.entries)) {
      throw new MemoryError('store_corrupt', 'The memory store file has an unexpected shape.', 500);
    }
    for (const entry of doc.entries) {
      if (entry === null || typeof entry !== 'object'
        || typeof entry.id !== 'string' || typeof entry.title !== 'string'
        || typeof entry.content !== 'string' || !Array.isArray(entry.tags)) {
        throw new MemoryError('store_corrupt', 'The memory store contains an invalid entry.', 500);
      }
    }
    if (target.projectKey !== undefined && doc.project !== target.projectKey) {
      throw new MemoryError('project_mismatch', 'The project memory file does not match its project key.', 500);
    }
    return doc;
  }

  function writeDoc(target, doc) {
    const dir = path.dirname(target.file);
    fs.mkdirSync(dir, { recursive: true });
    const payload = `${JSON.stringify(doc, null, 2)}\n`;
    const temp = path.join(dir, `.${path.basename(target.file)}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`);
    try {
      fs.writeFileSync(temp, payload, 'utf8');
      fs.renameSync(temp, target.file);
    } catch {
      try {
        fs.unlinkSync(temp);
      } catch {
        // Our own temporary file; ignore cleanup failure.
      }
      throw new MemoryError('store_write_failed', 'Could not write the memory store.', 500);
    }
  }

  function documentFor(target, now, entries) {
    return target.projectKey === undefined
      ? { version: STORE_VERSION, updatedAt: now, entries }
      : { version: STORE_VERSION, project: target.projectKey, updatedAt: now, entries };
  }

  function newId(scope) {
    const prefix = scope === 'global' ? 'g' : 'p';
    return `${prefix}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;
  }

  function list(scope, projectKey) {
    const target = targetFor(scope, projectKey);
    return sortEntries(readDoc(target).entries);
  }

  function get(scope, projectKey, id) {
    return list(scope, projectKey).find(entry => entry.id === id);
  }

  function findInVisible(id, projectKey) {
    if (typeof id !== 'string' || id.trim() === '') return undefined;
    const wanted = id.trim();
    const scopes = [];
    if (wanted.startsWith('g-')) {
      scopes.push('global');
    } else if (wanted.startsWith('p-')) {
      if (projectKey !== undefined) scopes.push('project');
    } else {
      scopes.push('project', 'global');
    }
    for (const scope of scopes) {
      let entry;
      try {
        entry = get(scope, projectKey, wanted);
      } catch (error) {
        if (error instanceof MemoryError && error.code === 'invalid_project') continue;
        throw error;
      }
      if (entry !== undefined) {
        return {
          scope,
          projectKey: scope === 'project' ? normalizeProjectKey(projectKey) : undefined,
          entry,
        };
      }
    }
    return undefined;
  }

  function visible(projectKey) {
    const project = projectKey === undefined ? [] : list('project', projectKey);
    return { global: list('global'), project };
  }

  function searchInVisible(query, projectKey, limit = LIMITS.searchResults) {
    if (typeof query !== 'string' || query.trim() === '') return [];
    const needle = query.trim().toLowerCase();
    const limitValue = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : LIMITS.searchResults;
    const hits = [];
    const pushMatches = (scope, entries) => {
      for (const entry of entries) {
        const haystack = `${entry.title}\n${entry.tags.join(' ')}\n${entry.content}`.toLowerCase();
        if (haystack.includes(needle)) {
          hits.push({
            scope,
            projectKey: scope === 'project' ? normalizeProjectKey(projectKey) : undefined,
            entry,
          });
        }
      }
    };
    pushMatches('global', list('global'));
    if (projectKey !== undefined) pushMatches('project', list('project', projectKey));
    hits.sort((a, b) => {
      const au = String(a.entry.updatedAt ?? '');
      const bu = String(b.entry.updatedAt ?? '');
      if (au !== bu) return au < bu ? 1 : -1;
      return String(a.entry.id).localeCompare(String(b.entry.id));
    });
    return hits.slice(0, limitValue);
  }

  function listProjects() {
    let names;
    try {
      names = fs.readdirSync(projectsDir);
    } catch (error) {
      if (error && error.code === 'ENOENT') return [];
      throw new MemoryError('store_read_failed', 'Could not read the project memory directory.', 500);
    }
    const projects = [];
    for (const name of names) {
      if (!name.endsWith('.json') || name.startsWith('.')) continue;
      let raw;
      try {
        raw = fs.readFileSync(path.join(projectsDir, name), 'utf8');
      } catch {
        continue;
      }
      let doc;
      try {
        doc = JSON.parse(raw);
      } catch {
        continue;
      }
      if (doc === null || typeof doc !== 'object' || typeof doc.project !== 'string' || !Array.isArray(doc.entries)) continue;
      projects.push({
        key: doc.project,
        count: doc.entries.length,
        updatedAt: typeof doc.updatedAt === 'string' ? doc.updatedAt : '',
      });
    }
    projects.sort((a, b) => a.key.localeCompare(b.key));
    return projects;
  }

  function save(input) {
    return enqueue(() => {
      if (input === null || typeof input !== 'object') throw new MemoryError('invalid_input', 'Memory input must be an object.');
      const target = targetFor(input.scope, input.projectKey);
      const data = validateInput(input);
      const doc = readDoc(target);
      const now = new Date().toISOString();
      if (data.id !== undefined) {
        const index = doc.entries.findIndex(entry => entry.id === data.id);
        if (index === -1) throw new MemoryError('memory_not_found', `No memory with id "${data.id}" exists in this scope.`, 404);
        const previous = doc.entries[index];
        const entry = { ...previous, title: data.title, content: data.content, tags: data.tags, updatedAt: now };
        doc.entries[index] = entry;
        writeDoc(target, documentFor(target, now, doc.entries));
        return entry;
      }
      if (doc.entries.length >= maxEntries) {
        throw new MemoryError('memory_limit', `This scope already holds ${maxEntries} memories. Delete an entry before adding another.`, 409);
      }
      let id = newId(target.scope);
      while (doc.entries.some(entry => entry.id === id)) id = newId(target.scope);
      const entry = { id, title: data.title, content: data.content, tags: data.tags, createdAt: now, updatedAt: now };
      doc.entries.push(entry);
      writeDoc(target, documentFor(target, now, doc.entries));
      return entry;
    });
  }

  function remove(input) {
    return enqueue(() => {
      if (input === null || typeof input !== 'object') throw new MemoryError('invalid_input', 'Memory input must be an object.');
      if (typeof input.id !== 'string' || input.id.trim() === '') throw new MemoryError('invalid_input', 'A memory id is required.');
      const target = targetFor(input.scope, input.projectKey);
      const doc = readDoc(target);
      const index = doc.entries.findIndex(entry => entry.id === input.id.trim());
      if (index === -1) return false;
      doc.entries.splice(index, 1);
      writeDoc(target, documentFor(target, new Date().toISOString(), doc.entries));
      return true;
    });
  }

  return {
    baseDir,
    globalFile,
    projectsDir,
    list,
    get,
    findInVisible,
    searchInVisible,
    visible,
    listProjects,
    save,
    remove,
    flush: () => queue,
  };
}
