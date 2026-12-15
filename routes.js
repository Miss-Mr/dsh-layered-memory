/**
 * Authenticated Host Fetch handler for the layered memory management panel.
 * The Connection service mounts this exact /api/layered-memory route; the
 * browser calls it with document-relative "api/layered-memory" fetches.
 */
import { LIMITS, MemoryError, normalizeProjectKey } from './store.js';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function fail(code, message, status = 400) {
  return json({ ok: false, code, message }, status);
}

export function createMemoryManagementHandler({ store, knownProjects, bodyBytes = LIMITS.requestBody } = {}) {
  if (!store) throw new Error('createMemoryManagementHandler requires a store.');
  if (typeof knownProjects !== 'function') throw new Error('createMemoryManagementHandler requires knownProjects().');
  const bodyLimit = Number.isInteger(bodyBytes) && bodyBytes > 0 ? bodyBytes : LIMITS.requestBody;

  function checkProject(raw) {
    if (typeof raw !== 'string' || raw.trim() === '') {
      throw new MemoryError('invalid_project', 'A project is required.');
    }
    const key = normalizeProjectKey(raw);
    const projects = knownProjects();
    if (!Array.isArray(projects) || !projects.some(project => project && project.key === key)) {
      throw new MemoryError('unknown_project', 'Unknown project.', 404);
    }
    return key;
  }

  async function readJson(request) {
    const header = request.headers.get('content-length');
    if (header !== null) {
      const length = Number(header);
      if (Number.isFinite(length) && length > bodyLimit) {
        throw new MemoryError('body_too_large', 'The request body is too large.', 413);
      }
    }
    let text;
    try {
      text = await request.text();
    } catch {
      throw new MemoryError('invalid_body', 'Could not read the request body.', 400);
    }
    if (text.length > bodyLimit) {
      throw new MemoryError('body_too_large', 'The request body is too large.', 413);
    }
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      throw new MemoryError('invalid_body', 'The request body must be JSON.', 400);
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw new MemoryError('invalid_body', 'The request body must be a JSON object.', 400);
    }
    return body;
  }

  return async function handle(request) {
    try {
      if (request.method === 'GET') {
        const url = new URL(request.url);
        const scope = url.searchParams.get('scope');
        if (scope === null || scope === '') {
          return json({ ok: true, projects: knownProjects(), globalCount: store.list('global').length });
        }
        if (scope === 'global') {
          return json({ ok: true, scope: 'global', entries: store.list('global') });
        }
        if (scope === 'project') {
          const key = checkProject(url.searchParams.get('project'));
          return json({ ok: true, scope: 'project', project: key, entries: store.list('project', key) });
        }
        return fail('invalid_scope', "scope must be 'global' or 'project'.", 400);
      }
      if (request.method === 'POST') {
        const body = await readJson(request);
        const scope = body.scope;
        if (scope !== 'global' && scope !== 'project') {
          return fail('invalid_scope', "scope must be 'global' or 'project'.", 400);
        }
        const projectKey = scope === 'project' ? checkProject(body.project) : undefined;
        const action = body.action;
        if (action === 'save') {
          const entry = await store.save({
            scope,
            projectKey,
            id: typeof body.id === 'string' && body.id.trim() !== '' ? body.id : undefined,
            title: body.title,
            content: body.content,
            tags: body.tags,
          });
          return json({
            ok: true,
            scope,
            ...(projectKey === undefined ? {} : { project: projectKey }),
            entry,
          });
        }
        if (action === 'delete') {
          if (typeof body.id !== 'string' || body.id.trim() === '') {
            return fail('invalid_input', 'A memory id is required.', 400);
          }
          const removed = await store.remove({ scope, projectKey, id: body.id.trim() });
          if (!removed) return fail('memory_not_found', 'Memory not found.', 404);
          return json({ ok: true, id: body.id.trim() });
        }
        return fail('invalid_action', "action must be 'save' or 'delete'.", 400);
      }
      return fail('method_not_allowed', 'Only GET and POST are supported.', 405);
    } catch (error) {
      if (error instanceof MemoryError) return fail(error.code, error.message, error.status || 400);
      return fail('internal_error', 'The memory operation failed.', 500);
    }
  };
}
