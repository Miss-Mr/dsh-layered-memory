import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../index.js';

const tempDirs = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function fakeContext() {
  const handlers = new Map();
  const sections = [];
  const tools = [];
  const routes = [];
  const project = path.join(os.tmpdir(), 'dsh-layered-memory-virtual-project');

  const promptService = {
    section(options) {
      sections.push(options);
      return () => {
        const index = sections.indexOf(options);
        if (index >= 0) sections.splice(index, 1);
      };
    },
  };
  const toolService = {
    register(definition) {
      tools.push(definition);
      return () => {
        const index = tools.indexOf(definition);
        if (index >= 0) tools.splice(index, 1);
      };
    },
  };
  const workspaceRegistry = { list: () => [] };
  const connectionService = {
    fetch: {
      register(route) {
        routes.push(route);
        return () => {};
      },
    },
  };
  const agent = {
    id: 'agent-1',
    session: { header: { cwd: project } },
    ctx: {
      get(name) {
        if (name === 'systemPrompt') return promptService;
        if (name === 'workingDirectory') return { get: () => project };
        if (name === 'workspaceRegistry') return workspaceRegistry;
        return undefined;
      },
      effect(callback) {
        return callback();
      },
    },
  };
  const scopeFor = () => ({
    get(name) {
      if (name === 'tools') return toolService;
      if (name === 'systemPrompt') return promptService;
      if (name === 'connection') return connectionService;
      if (name === 'agents') return { list: () => [agent] };
      return undefined;
    },
    effect(callback) {
      return callback();
    },
  });
  const ctx = {
    get(name) {
      if (name === 'workspaceRegistry') return workspaceRegistry;
      return undefined;
    },
    on(event, listener) {
      handlers.set(event, listener);
      return () => {};
    },
    inject(names, callback) {
      callback(scopeFor(names));
      return () => {};
    },
    effect(callback) {
      return callback();
    },
  };
  return { ctx, agent, sections, tools, handlers, routes };
}

test('apply registers the three tools and a dynamic per-agent index section', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-layered-memory-plugin-'));
  tempDirs.push(dir);
  const { ctx, agent, sections, tools, handlers, routes } = fakeContext();
  apply(ctx, { memoryDir: dir });

  assert.deepEqual(tools.map(tool => tool.name).sort(), ['memory_forget', 'memory_read', 'memory_remember']);
  const section = sections.find(item => item.name === 'layered-memory-index');
  assert.ok(section, 'index section should be registered on the agent context');
  assert.equal(section.interpolate, false);
  assert.equal(typeof section.text, 'function');
  assert.match(section.text(), /Global memory/);
  assert.ok(handlers.has('agent/created'));
  assert.ok(handlers.has('agent/disposed'));

  const remember = tools.find(tool => tool.name === 'memory_remember');
  const saved = await remember.execute({
    scope: 'project',
    title: 'Project note',
    content: 'Remember this for the project.',
  }, { agent });
  assert.equal(saved.ok, true);
  assert.match(section.text(), /Project note/);
  assert.equal(fs.existsSync(path.join(dir, 'projects')), true);

  const read = tools.find(tool => tool.name === 'memory_read');
  const listing = await read.execute({}, { agent });
  assert.equal(listing.ok, true);
  assert.match(listing.message, /Project note/);

  assert.equal(routes.length, 1);
  assert.equal(routes[0].path, '/api/layered-memory');
  assert.deepEqual(routes[0].methods, ['GET', 'POST']);
  assert.equal(routes[0].requestBody, 'buffered');
  const response = await routes[0].fetch(new Request(
    `http://local/api/layered-memory?scope=project&project=${encodeURIComponent(path.join(os.tmpdir(), 'dsh-layered-memory-virtual-project'))}`,
  ));
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.entries[0].title, 'Project note');
});
