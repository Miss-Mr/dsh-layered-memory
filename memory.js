/**
 * Prompt-index rendering and raw model tool definitions for layered memory.
 * No DSH or Cordis imports here so the bundled Node can test everything.
 */
import { LIMITS, MemoryError } from './store.js';

export const MEMORY_GUIDANCE = [
  'Layered memory is available: global memory is shared by every session and project; project memory belongs only to the current project.',
  'The lists below are only an index. Call memory_read with an id to load a memory in full, or with a query to search.',
  'When the user asks you to remember something, or a stable, reusable fact is clearly worth keeping, use memory_remember. Put project-specific facts in scope="project" and cross-project preferences or facts in scope="global"; choose by meaning, not by where you are.',
  'To promote a project memory to global: read it, rewrite the content for global reuse, save it with memory_remember(scope="global", ...), then optionally delete the project entry with memory_forget.',
  'Only save durable knowledge, not transient task state. Never store passwords, tokens, keys, or other secrets. Do not claim a memory was saved unless the tool call succeeded.',
].join('\n');

const TOOL_OUTPUT = {
  schema: {
    type: 'object',
    properties: {
      ok: { type: 'boolean' },
      message: { type: 'string' },
      code: { type: 'string' },
    },
    required: ['message'],
    additionalProperties: true,
  },
  render: (_args, value) => [{
    type: 'text',
    text: typeof value?.message === 'string' ? value.message : JSON.stringify(value),
  }],
};

export function clipText(value, max) {
  const chars = Array.from(String(value).replace(/\s+/g, ' ').trim());
  if (chars.length <= max) return chars.join('');
  return `${chars.slice(0, Math.max(1, max - 1)).join('')}…`;
}

function tagsLabel(tags, maxTags = 4, maxTagChars = 24) {
  if (!Array.isArray(tags) || tags.length === 0) return '';
  const shown = tags.slice(0, maxTags).map(tag => clipText(tag, maxTagChars));
  return `${shown.join(', ')}${tags.length > maxTags ? `, +${tags.length - maxTags}` : ''}`;
}

function indexLine(scope, entry) {
  const tags = tagsLabel(entry.tags);
  const tagsPart = tags === '' ? '' : ` [${tags}]`;
  return `- [${scope}] ${entry.id} — ${clipText(entry.title, 80)}${tagsPart} — ${clipText(entry.content, LIMITS.excerpt)}`;
}

function countLabel(count) {
  return `${count} ${count === 1 ? 'entry' : 'entries'}`;
}

function listingLine(scope, entry) {
  const tags = tagsLabel(entry.tags);
  const tagsPart = tags === '' ? '' : ` [${tags}]`;
  return `- [${scope}] ${entry.id} — ${clipText(entry.title, 120)}${tagsPart} — ${clipText(entry.content, 80)}`;
}

function renderScope(scope, entries, lineFor, maxEntries, budget) {
  if (entries.length === 0) return ['- (none)'];
  const lines = [];
  let used = 0;
  let shown = 0;
  for (const entry of entries) {
    if (shown >= maxEntries) break;
    const line = lineFor(scope, entry);
    if (shown > 0 && used + line.length + 1 > budget) break;
    lines.push(line);
    used += line.length + 1;
    shown += 1;
  }
  if (shown < entries.length) {
    lines.push(`- … ${entries.length - shown} more not shown; call memory_read (no arguments, or with a query) to browse or search.`);
  }
  return lines;
}

export function renderMemoryIndex(store, projectKey, options = {}) {
  const maxEntries = Number.isInteger(options.maxEntries) && options.maxEntries > 0
    ? options.maxEntries
    : LIMITS.indexEntries;
  const maxChars = Number.isInteger(options.maxChars) && options.maxChars > 0
    ? options.maxChars
    : LIMITS.indexChars;
  let visible;
  try {
    visible = store.visible(projectKey);
  } catch (error) {
    const code = error instanceof MemoryError ? error.code : 'store_unavailable';
    return [
      '# Layered memory',
      '',
      MEMORY_GUIDANCE,
      '',
      `Memory index unavailable (${code}). You may still call memory_remember or memory_read; do not assume a memory was saved or loaded if the tool reports an error.`,
    ].join('\n');
  }
  const perScopeBudget = Math.max(600, Math.floor((maxChars - 2000) / 2));
  const labelText = typeof options.projectLabel === 'string' && options.projectLabel.trim() !== ''
    ? options.projectLabel.trim()
    : projectKey;
  const lines = ['# Layered memory', '', MEMORY_GUIDANCE, ''];
  lines.push(`## Global memory (shared by all sessions and projects; ${countLabel(visible.global.length)})`);
  lines.push(...renderScope('global', visible.global, indexLine, maxEntries, perScopeBudget));
  lines.push('');
  if (projectKey === undefined) {
    lines.push('## Project memory (unavailable: this session has no working directory)');
    lines.push('- (none)');
  } else {
    lines.push(`## Project memory (${clipText(labelText, 160)}; ${countLabel(visible.project.length)})`);
    lines.push(...renderScope('project', visible.project, indexLine, maxEntries, perScopeBudget));
  }
  return lines.join('\n');
}

export function renderMemoryListing(store, projectKey, options = {}) {
  const maxEntries = Number.isInteger(options.maxEntries) && options.maxEntries > 0 ? options.maxEntries : 200;
  const maxChars = Number.isInteger(options.maxChars) && options.maxChars > 0 ? options.maxChars : 24000;
  let visible;
  try {
    visible = store.visible(projectKey);
  } catch (error) {
    const code = error instanceof MemoryError ? error.code : 'store_unavailable';
    return `Memory index unavailable (${code}).`;
  }
  const perScopeBudget = Math.max(1000, Math.floor((maxChars - 2000) / 2));
  const lines = ['# Layered memory index', 'Call memory_read with an id for full content.'];
  lines.push(`## Global memory (${countLabel(visible.global.length)})`);
  lines.push(...renderScope('global', visible.global, listingLine, maxEntries, perScopeBudget));
  lines.push('');
  if (projectKey === undefined) {
    lines.push('## Project memory (unavailable: this session has no working directory)');
    lines.push('- (none)');
  } else {
    lines.push(`## Project memory (${countLabel(visible.project.length)})`);
    lines.push(...renderScope('project', visible.project, listingLine, maxEntries, perScopeBudget));
  }
  return lines.join('\n');
}

function formatEntry(hit) {
  const tags = hit.entry.tags.length > 0 ? hit.entry.tags.join(', ') : '(none)';
  const where = hit.scope === 'global' ? 'global' : `project (${hit.projectKey})`;
  return [
    `${hit.entry.id} — ${hit.entry.title}`,
    `Scope: ${where}`,
    `Tags: ${tags}`,
    `Created: ${hit.entry.createdAt}`,
    `Updated: ${hit.entry.updatedAt}`,
    '',
    hit.entry.content,
  ].join('\n');
}

function failure(error) {
  if (error instanceof MemoryError) {
    return { ok: false, code: error.code, message: `Memory error (${error.code}): ${error.message}` };
  }
  return { ok: false, code: 'internal_error', message: 'The memory operation failed unexpectedly.' };
}

export function createMemoryTools({ store, projectKeyOf } = {}) {
  if (store === undefined || store === null || typeof store.save !== 'function') {
    throw new Error('createMemoryTools requires a memory store.');
  }
  const resolveProject = typeof projectKeyOf === 'function' ? projectKeyOf : () => undefined;
  const projectKeyFor = (agent) => {
    try {
      const key = resolveProject(agent);
      return typeof key === 'string' && key.trim() !== '' ? key : undefined;
    } catch {
      return undefined;
    }
  };
  const needProject = (agent) => {
    const key = projectKeyFor(agent);
    if (key === undefined) {
      throw new MemoryError(
        'project_unavailable',
        'This session has no project working directory; project memory is unavailable. Use scope="global" or open a session inside a project.',
      );
    }
    return key;
  };

  const remember = {
    name: 'memory_remember',
    description:
      'Create or update one long-term memory. scope="project" stores it for the current project; scope="global" stores it for every project. '
      + 'Omit id to create a new memory. Supply id and the same scope to update an existing memory (title and content are required and replace the old values). '
      + 'Only save durable information, never transient task state; never include passwords, tokens, or other secrets.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        scope: {
          type: 'string',
          enum: ['global', 'project'],
          description: 'global = shared by all sessions and projects; project = current project only.',
        },
        id: {
          type: 'string',
          description: 'Existing memory id to update in this scope. Omit to create a new memory.',
        },
        title: { type: 'string', description: 'Short title, at most 120 characters.' },
        content: { type: 'string', description: 'Full memory text, at most 8000 characters. Never include secrets.' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional short tags, at most 20.',
        },
      },
      required: ['scope', 'title', 'content'],
    },
    output: TOOL_OUTPUT,
    async execute(args, exec) {
      try {
        const input = args ?? {};
        if (input.scope !== 'global' && input.scope !== 'project') {
          throw new MemoryError('invalid_scope', "scope must be 'global' or 'project'.");
        }
        const scope = input.scope;
        const projectKey = scope === 'project' ? needProject(exec?.agent) : undefined;
        if (typeof input.id === 'string' && input.id.trim() !== '') {
          const id = input.id.trim();
          const owner = id.startsWith('g-') ? 'global' : id.startsWith('p-') ? 'project' : undefined;
          if (owner !== undefined && owner !== scope) {
            return {
              ok: false,
              code: 'scope_mismatch',
              message: `Memory id ${id} belongs to ${owner} memory; pass scope="${owner}" or omit id to create a new memory.`,
            };
          }
        }
        const entry = await store.save({
          scope,
          projectKey,
          id: input.id,
          title: input.title,
          content: input.content,
          tags: input.tags,
        });
        return { ok: true, message: `Saved ${scope} memory ${entry.id}: ${entry.title}` };
      } catch (error) {
        return failure(error);
      }
    },
  };

  const read = {
    name: 'memory_read',
    description:
      'Read or search layered memory visible to this session: global memory plus the current project memory. '
      + 'Pass id to load one memory in full; pass query for a case-insensitive literal search (returns matching ids and excerpts); '
      + 'omit both to list the indexes. Use this when the injected index is insufficient or truncated.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string', description: 'Memory id to read in full.' },
        query: {
          type: 'string',
          description: 'Case-insensitive literal text to search for in titles, tags, and content of global and current-project memories.',
        },
      },
    },
    output: TOOL_OUTPUT,
    async execute(args, exec) {
      try {
        const input = args ?? {};
        const projectKey = projectKeyFor(exec?.agent);
        if (input.id !== undefined) {
          if (typeof input.id !== 'string' || input.id.trim() === '') {
            throw new MemoryError('invalid_input', 'id must be a non-empty string.');
          }
          const hit = store.findInVisible(input.id, projectKey);
          if (hit === undefined) {
            return {
              ok: false,
              code: 'memory_not_found',
              message: `No memory with id ${input.id.trim()} is visible in global or current-project memory.`,
            };
          }
          return { ok: true, message: formatEntry(hit) };
        }
        if (input.query !== undefined) {
          if (typeof input.query !== 'string' || input.query.trim() === '') {
            throw new MemoryError('invalid_input', 'query must be a non-empty string.');
          }
          const query = input.query.trim();
          const hits = store.searchInVisible(query, projectKey, LIMITS.searchResults);
          if (hits.length === 0) {
            return { ok: true, message: `No memories in global or current-project memory match "${query}".` };
          }
          const lines = hits.map(hit => {
            const tags = tagsLabel(hit.entry.tags);
            const tagsPart = tags === '' ? '' : ` [${tags}]`;
            return `- [${hit.scope}] ${hit.entry.id} — ${hit.entry.title}${tagsPart}\n  ${clipText(hit.entry.content, 300)}`;
          });
          return {
            ok: true,
            message: `Found ${hits.length} matching memories (literal search). Use memory_read with an id for full text:\n${lines.join('\n')}`,
          };
        }
        return { ok: true, message: renderMemoryListing(store, projectKey) };
      } catch (error) {
        return failure(error);
      }
    },
  };

  const forget = {
    name: 'memory_forget',
    description:
      'Delete one memory by id from global or current-project memory. Memories of other projects are not addressable. '
      + 'Use when the user asks to forget something, or an entry is stale or wrong.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string', description: 'Memory id to delete (global or current-project memory).' },
      },
      required: ['id'],
    },
    output: TOOL_OUTPUT,
    async execute(args, exec) {
      try {
        const id = args?.id;
        if (typeof id !== 'string' || id.trim() === '') {
          throw new MemoryError('invalid_input', 'A memory id is required.');
        }
        const projectKey = projectKeyFor(exec?.agent);
        const hit = store.findInVisible(id, projectKey);
        if (hit === undefined) {
          return {
            ok: false,
            code: 'memory_not_found',
            message: `No memory with id ${id.trim()} is visible in global or current-project memory.`,
          };
        }
        const removed = await store.remove({ scope: hit.scope, projectKey: hit.projectKey, id: hit.entry.id });
        if (!removed) {
          return {
            ok: false,
            code: 'memory_not_found',
            message: `Memory ${hit.entry.id} was not found when deleting (it may have been removed already).`,
          };
        }
        return { ok: true, message: `Forgot ${hit.scope} memory ${hit.entry.id}: ${hit.entry.title}` };
      } catch (error) {
        return failure(error);
      }
    },
  };

  return [remember, read, forget];
}
