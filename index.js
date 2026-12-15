/** Host side of the layered memory plugin: tools and the injected prompt index. */
import path from 'node:path';
import { createMemoryStore, normalizeProjectKey, LIMITS } from './store.js';
import { createMemoryTools, renderMemoryIndex } from './memory.js';
import { createMemoryManagementHandler } from './routes.js';

export const name = 'layered-memory';

function serviceOf(ctx, agent, serviceName) {
  try {
    const fromAgent = agent?.ctx?.get?.(serviceName);
    if (fromAgent !== undefined && fromAgent !== null) return fromAgent;
  } catch {
    // Optional services may be absent in minimal compositions.
  }
  try {
    return typeof ctx.get === 'function' ? ctx.get(serviceName) : undefined;
  } catch {
    return undefined;
  }
}

function isInsidePath(child, parent) {
  if (child === parent) return true;
  return child.startsWith(parent + (parent.endsWith(path.sep) ? '' : path.sep));
}

/**
 * Plugin activation.
 * @param ctx - Host plugin context.
 * @param config - Optional row config: memoryDir, maxIndexEntries, maxIndexChars.
 */
export function apply(ctx, config = {}) {
  const settings = config !== null && typeof config === 'object' ? config : {};
  const store = createMemoryStore({
    baseDir: typeof settings.memoryDir === 'string' && settings.memoryDir.trim() !== ''
      ? settings.memoryDir
      : undefined,
  });
  const maxIndexEntries = Number.isInteger(settings.maxIndexEntries) && settings.maxIndexEntries > 0
    ? settings.maxIndexEntries
    : LIMITS.indexEntries;
  const maxIndexChars = Number.isInteger(settings.maxIndexChars) && settings.maxIndexChars > 0
    ? settings.maxIndexChars
    : LIMITS.indexChars;

  function resolveProjectInfo(agent) {
    let cwd = '';
    const workingDirectory = serviceOf(ctx, agent, 'workingDirectory');
    try {
      if (workingDirectory && typeof workingDirectory.get === 'function' && agent?.session) {
        cwd = workingDirectory.get(agent.session);
      }
    } catch {
      cwd = '';
    }
    if (typeof cwd !== 'string' || cwd.trim() === '') {
      const headerCwd = agent?.session?.header?.cwd;
      if (typeof headerCwd === 'string') cwd = headerCwd;
    }
    if (typeof cwd !== 'string' || cwd.trim() === '') return { key: undefined, label: undefined };

    let cwdKey;
    try {
      cwdKey = normalizeProjectKey(cwd);
    } catch {
      return { key: undefined, label: undefined };
    }

    let bestKey = cwdKey;
    let bestLabel = cwdKey;
    let bestLength = -1;
    const registry = serviceOf(ctx, agent, 'workspaceRegistry');
    let workspaces = [];
    if (registry && typeof registry.list === 'function') {
      try {
        workspaces = registry.list();
      } catch {
        workspaces = [];
      }
    }
    for (const workspace of Array.isArray(workspaces) ? workspaces : []) {
      if (!workspace || typeof workspace.path !== 'string') continue;
      let workspaceKey;
      try {
        workspaceKey = normalizeProjectKey(workspace.path);
      } catch {
        continue;
      }
      if (!isInsidePath(cwdKey, workspaceKey) || workspaceKey.length <= bestLength) continue;
      bestLength = workspaceKey.length;
      bestKey = workspaceKey;
      bestLabel = typeof workspace.title === 'string' && workspace.title.trim() !== ''
        ? workspace.title.trim()
        : workspaceKey;
    }
    return { key: bestKey, label: bestLabel };
  }

  const installedAgents = new Map();

  function disarm(disposer) {
    if (typeof disposer === 'function') disposer();
    else if (disposer !== null && typeof disposer === 'object' && typeof disposer.dispose === 'function') disposer.dispose();
  }

  function installAgent(agent) {
    if (agent === undefined || agent === null || installedAgents.has(agent.id)) return;
    const agentCtx = agent.ctx;
    if (agentCtx === undefined || typeof agentCtx.effect !== 'function' || typeof agentCtx.get !== 'function') return;
    let prompt;
    try {
      prompt = agentCtx.get('systemPrompt');
    } catch {
      prompt = undefined;
    }
    if (prompt === undefined || typeof prompt.section !== 'function') return;
    const disposer = agentCtx.effect(() => {
      const registration = prompt.section({
        name: 'layered-memory-index',
        order: 162,
        interpolate: false,
        text: () => {
          const project = resolveProjectInfo(agent);
          return renderMemoryIndex(store, project.key, {
            projectLabel: project.label,
            maxEntries: maxIndexEntries,
            maxChars: maxIndexChars,
          });
        },
      });
      return () => disarm(registration);
    }, 'layered-memory: prompt index');
    installedAgents.set(agent.id, disposer);
  }

  function uninstallAgent(agent) {
    if (agent === undefined || agent === null) return;
    const disposer = installedAgents.get(agent.id);
    if (disposer !== undefined) {
      installedAgents.delete(agent.id);
      disarm(disposer);
    }
  }

  function listKnownProjects() {
    const projects = new Map();
    const registry = serviceOf(ctx, undefined, 'workspaceRegistry');
    let workspaces = [];
    if (registry && typeof registry.list === 'function') {
      try {
        workspaces = registry.list();
      } catch {
        workspaces = [];
      }
    }
    for (const workspace of Array.isArray(workspaces) ? workspaces : []) {
      if (!workspace || typeof workspace.path !== 'string') continue;
      let key;
      try {
        key = normalizeProjectKey(workspace.path);
      } catch {
        continue;
      }
      projects.set(key, {
        key,
        path: key,
        title: typeof workspace.title === 'string' && workspace.title.trim() !== ''
          ? workspace.title.trim()
          : (path.basename(key) || key),
        count: 0,
        stored: false,
      });
    }
    for (const stored of store.listProjects()) {
      const existing = projects.get(stored.key);
      if (existing !== undefined) {
        existing.count = stored.count;
        existing.stored = true;
      } else {
        projects.set(stored.key, {
          key: stored.key,
          path: stored.key,
          title: path.basename(stored.key) || stored.key,
          count: stored.count,
          stored: true,
        });
      }
    }
    return [...projects.values()].sort((a, b) => a.key.localeCompare(b.key));
  }

  ctx.on('agent/created', payload => installAgent(payload?.agent));
  ctx.on('agent/disposed', payload => uninstallAgent(payload?.agent));

  ctx.inject(['systemPrompt'], (promptCtx) => {
    const agents = promptCtx.get('agents');
    if (agents !== undefined && typeof agents.list === 'function') {
      for (const agent of agents.list()) installAgent(agent);
    }
    promptCtx.effect(() => () => {
      for (const [id, disposer] of installedAgents) {
        installedAgents.delete(id);
        disarm(disposer);
      }
    }, 'layered-memory: prompt teardown');
  });

  ctx.inject(['tools'], (toolsCtx) => {
    const tools = toolsCtx.get('tools');
    if (tools === undefined || typeof tools.register !== 'function') return;
    const definitions = createMemoryTools({
      store,
      projectKeyOf: agent => resolveProjectInfo(agent).key,
    });
    for (const definition of definitions) {
      toolsCtx.effect(() => tools.register(definition), `layered-memory: ${definition.name}`);
    }
  });

  ctx.inject(['connection'], (connectionCtx) => {
    const connection = connectionCtx.get('connection');
    const fetchRoutes = connection?.fetch;
    if (!fetchRoutes || typeof fetchRoutes.register !== 'function') return;
    connectionCtx.effect(() => {
      const handler = createMemoryManagementHandler({ store, knownProjects: listKnownProjects });
      return fetchRoutes.register({
        path: '/api/layered-memory',
        methods: ['GET', 'POST'],
        requestBody: 'buffered',
        fetch: handler,
      });
    }, 'layered-memory: management route');
  });
}
