import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const clientUrl = new URL('../client.js', import.meta.url);

test('client registers the Memory panel and sidebar entry', async () => {
  let loaded;
  const previousWindow = globalThis.window;
  globalThis.window = {
    __ModuleLoader__: {
      load(entry) {
        loaded = entry;
      },
    },
  };
  try {
    await import(clientUrl.href);
    assert.ok(loaded, 'client module should call __ModuleLoader__.load');
    assert.equal(loaded.id, 'dsh-layered-memory');
    assert.equal(typeof loaded.factory, 'function');

    const fakeReact = { createElement: () => null };
    const plugin = loaded.factory(name => {
      if (name === 'react') return fakeReact;
      throw new Error(`unexpected client import: ${name}`);
    });
    assert.deepEqual(plugin.inject, ['slots', 'locale']);

    const calls = [];
    const ctx = {
      effect(callback) {
        return callback();
      },
      locale: {
        register(namespace, dictionaries) {
          calls.push(['locale.register', namespace, dictionaries]);
          return () => {};
        },
        bind() {
          return key => key;
        },
      },
      slots: {
        inject(key, callback) {
          calls.push(['slots.inject', key]);
          return callback();
        },
        register(options, component) {
          calls.push(['slots.register', options, component]);
          return () => {};
        },
      },
    };
    plugin.apply(ctx);

    const registrations = calls.filter(call => call[0] === 'slots.register');
    assert.deepEqual(registrations.map(call => call[1].name).sort(), ['main', 'sidebar.panellist']);
    const main = registrations.find(call => call[1].name === 'main');
    assert.equal(main[1].key, 'layered-memory');
    assert.equal(main[1].locale, 'layeredMemory');
    assert.equal(typeof main[2], 'function');
    const sidebar = registrations.find(call => call[1].name === 'sidebar.panellist');
    assert.equal(sidebar[1].id, 'layered-memory');
    assert.equal(typeof sidebar[1].label, 'function');
    assert.equal(typeof sidebar[2], 'function');
    assert.equal(sidebar[1].label(), 'nav');

    const locale = calls.find(call => call[0] === 'locale.register');
    assert.equal(locale[1], 'layeredMemory');
    assert.ok(locale[2].zh && locale[2].en);
    assert.deepEqual(Object.keys(locale[2].zh).sort(), Object.keys(locale[2].en).sort());
    for (const key of ['unsavedChanges', 'discardChanges', 'keepEditing', 'unknownProject', 'memoryLimit']) {
      assert.equal(typeof locale[2].zh[key], 'string');
      assert.equal(typeof locale[2].en[key], 'string');
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('client source is theme-token based and imports no Harness client modules', () => {
  const source = fs.readFileSync(clientUrl, 'utf8');
  assert.doesNotMatch(source, /@deepseek-ai\/dsh-client-/);
  assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(source, /\brgba?\(/);
  assert.match(source, /--dsw-alias-bg-base/);
  assert.match(source, /--dsw-alias-brand-primary/);
  assert.match(source, /--dsw-alias-state-error-primary/);
  assert.doesNotMatch(source, /require\(['"]@deepseek-ai/);
  assert.match(source, /require\('react'\)/);
});
