import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createMemoryStore, normalizeProjectKey, MemoryError, LIMITS } from '../store.js';

const tempDirs = [];

function makeStore(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-layered-memory-'));
  tempDirs.push(dir);
  return { dir, store: createMemoryStore({ baseDir: dir, ...options }) };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

test('global memory CRUD persists across store instances', async () => {
  const { dir, store } = makeStore();
  assert.deepEqual(store.list('global'), []);

  const created = await store.save({
    scope: 'global',
    title: '  Reply language  ',
    content: 'Use Chinese.\nKeep code as is.',
    tags: ['prefs', 'Prefs', ' '],
  });
  assert.match(created.id, /^g-/);
  assert.equal(created.title, 'Reply language');
  assert.deepEqual(created.tags, ['prefs']);
  assert.equal(created.content, 'Use Chinese.\nKeep code as is.');
  assert.equal(store.get('global', undefined, created.id).title, 'Reply language');

  const updated = await store.save({
    scope: 'global',
    id: created.id,
    title: 'Language',
    content: 'Use Simplified Chinese.',
    tags: ['prefs'],
  });
  assert.equal(updated.createdAt, created.createdAt);
  assert.equal(updated.title, 'Language');
  assert.equal(store.list('global').length, 1);

  const reopened = createMemoryStore({ baseDir: dir });
  assert.equal(reopened.get('global', undefined, created.id).content, 'Use Simplified Chinese.');

  assert.equal(await store.remove({ scope: 'global', id: created.id }), true);
  assert.equal(store.list('global').length, 0);
  assert.equal(await store.remove({ scope: 'global', id: created.id }), false);
});

test('project memories stay isolated while global memories stay visible', async () => {
  const { dir, store } = makeStore();
  const projectA = path.join(dir, 'project-a');
  const projectB = path.join(dir, 'project-b');

  const globalEntry = await store.save({ scope: 'global', title: 'Global', content: 'shared' });
  const a = await store.save({ scope: 'project', projectKey: projectA, title: 'A only', content: 'alpha' });
  const b = await store.save({ scope: 'project', projectKey: projectB, title: 'B only', content: 'beta' });
  assert.match(a.id, /^p-/);
  assert.match(b.id, /^p-/);

  assert.equal(store.list('global').length, 1);
  assert.equal(store.list('project', projectA).length, 1);
  assert.equal(store.list('project', projectA)[0].title, 'A only');
  assert.equal(store.list('project', projectB)[0].title, 'B only');
  assert.equal(store.get('project', projectA, b.id), undefined);
  assert.deepEqual(store.visible(projectA).project.map(entry => entry.title), ['A only']);

  assert.equal(store.findInVisible(globalEntry.id, projectA).entry.title, 'Global');
  assert.equal(store.findInVisible(a.id, projectA).scope, 'project');
  assert.equal(store.findInVisible(a.id, projectB), undefined);

  const projects = store.listProjects();
  assert.deepEqual(
    projects.map(project => project.key).sort(),
    [normalizeProjectKey(projectA), normalizeProjectKey(projectB)].sort(),
  );
  assert.equal(projects.find(project => project.key === normalizeProjectKey(projectA)).count, 1);

  assert.equal(store.searchInVisible('alpha', projectA).length, 1);
  assert.equal(store.searchInVisible('alpha', projectB).length, 0);
});

test('project keys normalize trailing separators and case on Windows', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-layered-memory-key-'));
  tempDirs.push(dir);
  const base = path.join(dir, 'Project');
  assert.equal(normalizeProjectKey(`${base}${path.sep}`), normalizeProjectKey(base));
  if (process.platform === 'win32') {
    assert.equal(normalizeProjectKey(base.toUpperCase()), normalizeProjectKey(base));
  }
  assert.throws(() => normalizeProjectKey(''), error => error instanceof MemoryError && error.code === 'invalid_project');
});

test('input validation rejects bad values', async () => {
  const { store } = makeStore();
  const rejects = (input, code) => assert.rejects(
    store.save(input),
    error => error instanceof MemoryError && error.code === code,
  );

  await rejects({ scope: 'global', title: '', content: 'x' }, 'invalid_input');
  await rejects({ scope: 'global', title: 't', content: '' }, 'invalid_input');
  await rejects({ scope: 'global', title: 'a'.repeat(LIMITS.title + 1), content: 'x' }, 'invalid_input');
  await rejects({ scope: 'global', title: 't', content: 'a'.repeat(LIMITS.content + 1) }, 'invalid_input');
  await rejects({
    scope: 'global',
    title: 't',
    content: 'x',
    tags: Array.from({ length: LIMITS.tags + 1 }, (_, index) => `tag${index}`),
  }, 'invalid_input');
  await rejects({ scope: 'global', title: 't', content: 'x', tags: ['a'.repeat(LIMITS.tag + 1)] }, 'invalid_input');
  await rejects({ scope: 'global', title: 't', content: 'x', id: 'missing' }, 'memory_not_found');
  await rejects({ scope: 'bogus', title: 't', content: 'x' }, 'invalid_scope');
  await rejects({ scope: 'project', title: 't', content: 'x' }, 'invalid_project');

  const saved = await store.save({ scope: 'global', title: 't', content: 'x', tags: [' a ', 'a', 'B'] });
  assert.deepEqual(saved.tags, ['a', 'B']);
  assert.equal(store.list('global').length, 1);
});

test('entry count limit applies per scope', async () => {
  const { dir, store } = makeStore({ maxEntries: 2 });
  await store.save({ scope: 'global', title: 'one', content: '1' });
  await store.save({ scope: 'global', title: 'two', content: '2' });
  await assert.rejects(
    store.save({ scope: 'global', title: 'three', content: '3' }),
    error => error instanceof MemoryError && error.code === 'memory_limit',
  );

  const projectEntry = await store.save({
    scope: 'project',
    projectKey: path.join(dir, 'proj'),
    title: 'project',
    content: 'p',
  });
  assert.match(projectEntry.id, /^p-/);

  const existing = store.list('global')[0];
  await store.save({ scope: 'global', id: existing.id, title: 'updated', content: 'updated' });
  assert.equal(store.list('global').length, 2);
});

test('concurrent writes are serialized and leave no temp files', async () => {
  const { dir, store } = makeStore();
  const created = await Promise.all(Array.from({ length: 20 }, (_, index) => store.save({
    scope: 'global',
    title: `t${index}`,
    content: `c${index}`,
  })));
  assert.equal(new Set(created.map(entry => entry.id)).size, 20);
  assert.equal(store.list('global').length, 20);

  const target = created[0];
  await Promise.all(Array.from({ length: 8 }, (_, index) => store.save({
    scope: 'global',
    id: target.id,
    title: `u${index}`,
    content: `v${index}`,
  })));
  assert.equal(store.get('global', undefined, target.id).title, 'u7');
  assert.deepEqual(fs.readdirSync(dir).filter(name => name.endsWith('.tmp')), []);
});

test('corrupt stores fail closed and are not overwritten', async () => {
  const { dir, store } = makeStore();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'global.json');
  fs.writeFileSync(file, '{oops', 'utf8');
  assert.throws(() => store.list('global'), error => error instanceof MemoryError && error.code === 'store_corrupt');
  await assert.rejects(
    store.save({ scope: 'global', title: 't', content: 'c' }),
    error => error instanceof MemoryError && error.code === 'store_corrupt',
  );
  assert.equal(fs.readFileSync(file, 'utf8'), '{oops');
});
