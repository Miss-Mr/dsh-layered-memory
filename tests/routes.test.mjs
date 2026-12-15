import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createMemoryStore, normalizeProjectKey } from '../store.js';
import { createMemoryManagementHandler } from '../routes.js';

const tempDirs = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function setup(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-layered-memory-routes-'));
  tempDirs.push(dir);
  const store = createMemoryStore({ baseDir: dir });
  const project = path.join(dir, 'project');
  const projectKey = normalizeProjectKey(project);
  const known = [{ key: projectKey, path: projectKey, title: 'Project', count: 0, stored: false }];
  const handler = createMemoryManagementHandler({
    store,
    knownProjects: () => known,
    ...options,
  });
  const get = async query => {
    const response = await handler(new Request(`http://local/api/layered-memory${query}`));
    return { status: response.status, body: await response.json() };
  };
  const post = async body => {
    const payload = typeof body === 'string' ? body : JSON.stringify(body);
    const response = await handler(new Request('http://local/api/layered-memory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
    }));
    return { status: response.status, body: await response.json() };
  };
  return { dir, store, project, projectKey, known, handler, get, post };
}

test('GET lists projects, global memories, and project memories', async () => {
  const { store, project, projectKey, get } = setup();
  const projects = await get('');
  assert.equal(projects.status, 200);
  assert.equal(projects.body.ok, true);
  assert.equal(projects.body.globalCount, 0);
  assert.equal(projects.body.projects.length, 1);
  assert.equal(projects.body.projects[0].key, projectKey);

  await store.save({ scope: 'global', title: 'G', content: 'global' });
  await store.save({ scope: 'project', projectKey: project, title: 'P', content: 'project' });

  const globalList = await get('?scope=global');
  assert.equal(globalList.body.entries.length, 1);
  assert.equal(globalList.body.entries[0].title, 'G');

  const projectList = await get(`?scope=project&project=${encodeURIComponent(project)}`);
  assert.equal(projectList.body.entries.length, 1);
  assert.equal(projectList.body.entries[0].title, 'P');
  assert.equal(projectList.body.project, projectKey);

  const missingProject = await get('?scope=project');
  assert.equal(missingProject.status, 400);
  assert.equal(missingProject.body.code, 'invalid_project');
  const unknown = await get(`?scope=project&project=${encodeURIComponent(path.join(store.baseDir, 'nope'))}`);
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.code, 'unknown_project');
  const badScope = await get('?scope=bogus');
  assert.equal(badScope.status, 400);
  assert.equal(badScope.body.code, 'invalid_scope');
});

test('POST saves, updates, and deletes memories per scope', async () => {
  const { store, project, post } = setup();
  const savedGlobal = await post({ action: 'save', scope: 'global', title: 'G', content: 'global' });
  assert.equal(savedGlobal.status, 200);
  const globalId = savedGlobal.body.entry.id;
  assert.match(globalId, /^g-/);

  const savedProject = await post({
    action: 'save',
    scope: 'project',
    project,
    title: 'P',
    content: 'project',
    tags: ['x'],
  });
  assert.equal(savedProject.status, 200);
  const projectId = savedProject.body.entry.id;
  assert.match(projectId, /^p-/);

  const updated = await post({
    action: 'save',
    scope: 'global',
    id: globalId,
    title: 'G2',
    content: 'updated',
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.entry.title, 'G2');

  const deleted = await post({ action: 'delete', scope: 'project', project, id: projectId });
  assert.equal(deleted.status, 200);
  assert.equal(store.list('project', project).length, 0);

  const deletedAgain = await post({ action: 'delete', scope: 'project', project, id: projectId });
  assert.equal(deletedAgain.status, 404);
  assert.equal(deletedAgain.body.code, 'memory_not_found');
  assert.equal(store.list('global').length, 1);
});

test('management requests validate input and enforce size limits', async () => {
  const { store, project, handler, post } = setup({ bodyBytes: 500 });
  const tooBig = await post({
    action: 'save',
    scope: 'global',
    title: 'T',
    content: 'x'.repeat(600),
  });
  assert.equal(tooBig.status, 413);
  assert.equal(tooBig.body.code, 'body_too_large');
  assert.equal(store.list('global').length, 0);

  const malformed = await post('{not json');
  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.code, 'invalid_body');

  const invalidAction = await post({ action: 'nope', scope: 'global' });
  assert.equal(invalidAction.status, 400);
  assert.equal(invalidAction.body.code, 'invalid_action');

  const invalidProject = await post({
    action: 'save',
    scope: 'project',
    project: path.join(store.baseDir, 'unknown'),
    title: 'T',
    content: 'C',
  });
  assert.equal(invalidProject.status, 404);
  assert.equal(invalidProject.body.code, 'unknown_project');

  const emptyTitle = await post({ action: 'save', scope: 'global', title: '', content: 'C' });
  assert.equal(emptyTitle.status, 400);
  assert.equal(emptyTitle.body.code, 'invalid_input');

  const valid = await post({ action: 'save', scope: 'global', title: 'T', content: 'C' });
  assert.equal(valid.status, 200);

  const putResponse = await handler(new Request('http://local/api/layered-memory', { method: 'PUT' }));
  assert.equal(putResponse.status, 405);
});
