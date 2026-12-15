import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createMemoryStore } from '../store.js';
import { createMemoryTools, renderMemoryIndex } from '../memory.js';

const tempDirs = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-layered-memory-tools-'));
  tempDirs.push(dir);
  const store = createMemoryStore({ baseDir: dir });
  const tools = Object.fromEntries(
    createMemoryTools({ store, projectKeyOf: agent => agent?.projectKey }).map(tool => [tool.name, tool]),
  );
  const exec = projectKey => ({
    agent: projectKey === undefined ? undefined : { projectKey },
  });
  return { dir, store, tools, exec };
}

const run = (tool, args, exec) => tool.execute(args, exec);

test('tools expose the planned names and schemas', () => {
  const { tools } = setup();
  assert.deepEqual(Object.keys(tools).sort(), ['memory_forget', 'memory_read', 'memory_remember']);
  for (const tool of Object.values(tools)) {
    assert.equal(tool.parameters.type, 'object');
    assert.equal(typeof tool.execute, 'function');
    assert.deepEqual(tool.output.render({}, { message: 'hello' }), [{ type: 'text', text: 'hello' }]);
  }
  assert.deepEqual(tools.memory_remember.parameters.properties.scope.enum, ['global', 'project']);
  assert.ok(tools.memory_remember.parameters.required.includes('scope'));
  assert.ok(tools.memory_remember.parameters.required.includes('title'));
  assert.ok(tools.memory_remember.parameters.required.includes('content'));
});

test('index includes global and current-project entries only', async () => {
  const { dir, store, tools, exec } = setup();
  const projectA = path.join(dir, 'project-a');
  const projectB = path.join(dir, 'project-b');

  const globalSaved = await run(tools.memory_remember, {
    scope: 'global',
    title: 'Global pref',
    content: 'Use Chinese.',
  }, exec(projectA));
  assert.equal(globalSaved.ok, true);
  const aSaved = await run(tools.memory_remember, {
    scope: 'project',
    title: 'A fact',
    content: 'A uses tabs.',
    tags: ['style'],
  }, exec(projectA));
  assert.equal(aSaved.ok, true);
  const bSaved = await run(tools.memory_remember, {
    scope: 'project',
    title: 'B secret',
    content: 'B uses spaces.',
  }, exec(projectB));
  assert.equal(bSaved.ok, true);

  const textA = renderMemoryIndex(store, projectA, { projectLabel: 'Project A' });
  assert.match(textA, /Global pref/);
  assert.match(textA, /A fact/);
  assert.doesNotMatch(textA, /B secret/);
  assert.match(textA, /\[project\]/);
  assert.match(textA, /\[global\]/);
  assert.match(textA, /Project A/);
  assert.match(textA, /memory_read/);
  assert.match(textA, /Never store passwords/);

  const textB = renderMemoryIndex(store, projectB);
  assert.match(textB, /B secret/);
  assert.doesNotMatch(textB, /A fact/);
});

test('index handles empty memory and truncation', async () => {
  const { store, tools, exec } = setup();
  const empty = renderMemoryIndex(store, undefined);
  assert.match(empty, /\(none\)/);
  assert.match(empty, /unavailable/);

  for (let index = 0; index < 5; index += 1) {
    const saved = await run(tools.memory_remember, {
      scope: 'global',
      title: `G${index}`,
      content: `content ${index}`,
    }, exec());
    assert.equal(saved.ok, true);
  }

  const text = renderMemoryIndex(store, undefined, { maxEntries: 2 });
  const shown = text.split('\n').filter(line => line.startsWith('- [global] '));
  assert.equal(shown.length, 2);
  assert.match(text, /3 more not shown/);
});

test('memory_read loads full text and literal search', async () => {
  const { dir, store, tools, exec } = setup();
  const project = path.join(dir, 'proj');
  const saved = await run(tools.memory_remember, {
    scope: 'project',
    title: 'Deploy',
    content: 'Blue-green rollout with rollback.',
    tags: ['ops'],
  }, exec(project));
  assert.equal(saved.ok, true);
  const id = store.list('project', project)[0].id;

  const full = await run(tools.memory_read, { id }, exec(project));
  assert.equal(full.ok, true);
  assert.match(full.message, /Blue-green rollout/);
  assert.match(full.message, /Scope: project/);

  const found = await run(tools.memory_read, { query: 'BLUE-GREEN' }, exec(project));
  assert.match(found.message, /Found 1 matching/);
  assert.match(found.message, /Deploy/);

  const none = await run(tools.memory_read, { query: 'purple' }, exec(project));
  assert.match(none.message, /No memories/);

  const listing = await run(tools.memory_read, {}, exec(project));
  assert.equal(listing.ok, true);
  assert.match(listing.message, /Deploy/);
});

test('tools keep project memories isolated and block cross-project access', async () => {
  const { dir, store, tools, exec } = setup();
  const projectA = path.join(dir, 'a');
  const projectB = path.join(dir, 'b');

  const inB = await run(tools.memory_remember, {
    scope: 'project',
    title: 'B only',
    content: 'beta',
  }, exec(projectB));
  assert.equal(inB.ok, true);
  const bId = store.list('project', projectB)[0].id;

  const readFromA = await run(tools.memory_read, { id: bId }, exec(projectA));
  assert.equal(readFromA.ok, false);
  assert.equal(readFromA.code, 'memory_not_found');
  const forgetFromA = await run(tools.memory_forget, { id: bId }, exec(projectA));
  assert.equal(forgetFromA.ok, false);
  const searchFromA = await run(tools.memory_read, { query: 'beta' }, exec(projectA));
  assert.match(searchFromA.message, /No memories/);

  const noProject = await run(tools.memory_remember, {
    scope: 'project',
    title: 'x',
    content: 'x',
  }, exec());
  assert.equal(noProject.ok, false);
  assert.equal(noProject.code, 'project_unavailable');

  const globalOk = await run(tools.memory_remember, {
    scope: 'global',
    title: 'G',
    content: 'g',
  }, exec());
  assert.equal(globalOk.ok, true);
});

test('memory_remember updates require matching scope', async () => {
  const { store, tools, exec } = setup();
  const project = 'project-one';
  const created = await run(tools.memory_remember, {
    scope: 'project',
    title: 'T',
    content: 'old',
  }, exec(project));
  assert.equal(created.ok, true);
  const id = store.list('project', project)[0].id;

  const wrongScope = await run(tools.memory_remember, {
    scope: 'global',
    id,
    title: 'T2',
    content: 'new',
  }, exec(project));
  assert.equal(wrongScope.ok, false);
  assert.equal(wrongScope.code, 'scope_mismatch');

  const missing = await run(tools.memory_remember, {
    scope: 'global',
    id: 'g-missing',
    title: 'T2',
    content: 'new',
  }, exec(project));
  assert.equal(missing.ok, false);
  assert.equal(missing.code, 'memory_not_found');

  const updated = await run(tools.memory_remember, {
    scope: 'project',
    id,
    title: 'T2',
    content: 'new',
  }, exec(project));
  assert.equal(updated.ok, true);
  assert.equal(store.get('project', project, id).content, 'new');
  assert.equal(store.get('project', project, id).title, 'T2');
});

test('a project memory can be rewritten and promoted to global', async () => {
  const { store, tools, exec } = setup();
  const project = path.join(store.baseDir, 'virtual-project');
  const created = await run(tools.memory_remember, {
    scope: 'project',
    title: 'Project fact',
    content: 'This repo uses pnpm.',
    tags: ['project'],
  }, exec(project));
  assert.equal(created.ok, true);
  const projectId = store.list('project', project)[0].id;

  const read = await run(tools.memory_read, { id: projectId }, exec(project));
  assert.match(read.message, /pnpm/);

  const saved = await run(tools.memory_remember, {
    scope: 'global',
    title: 'Package manager preference',
    content: 'Prefer pnpm for Node projects.',
    tags: ['preference'],
  }, exec(project));
  assert.equal(saved.ok, true);
  const globalId = store.list('global')[0].id;
  assert.match(globalId, /^g-/);

  const index = renderMemoryIndex(store, project);
  assert.match(index, /Package manager preference/);

  const forgotten = await run(tools.memory_forget, { id: projectId }, exec(project));
  assert.equal(forgotten.ok, true);
  assert.equal(store.list('project', project).length, 0);
  assert.equal(store.list('global').length, 1);
});

test('tool errors are returned instead of thrown', async () => {
  const { tools, exec } = setup();
  const badScope = await run(tools.memory_remember, {
    scope: 'nope',
    title: 't',
    content: 'c',
  }, exec());
  assert.equal(badScope.ok, false);
  assert.equal(badScope.code, 'invalid_scope');

  const emptyTitle = await run(tools.memory_remember, {
    scope: 'global',
    title: '',
    content: 'c',
  }, exec());
  assert.equal(emptyTitle.ok, false);
  assert.equal(emptyTitle.code, 'invalid_input');

  const forgetMissing = await run(tools.memory_forget, { id: 'g-nope' }, exec());
  assert.equal(forgetMissing.ok, false);
  assert.equal(forgetMissing.code, 'memory_not_found');

  const readIdMissing = await run(tools.memory_read, { id: 'g-nope' }, exec());
  assert.equal(readIdMissing.ok, false);
});
