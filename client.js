window.__ModuleLoader__.load({
  id: 'dsh-layered-memory',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'layeredMemory';
    const API = 'api/layered-memory';

    const zh = {
      nav: '记忆',
      title: '记忆',
      subtitle: '全局与项目分层长期记忆',
      tabGlobal: '全局',
      tabProject: '项目',
      search: '搜索记忆',
      newButton: '新建记忆',
      editButton: '编辑',
      deleteButton: '删除',
      confirmDelete: '确认删除',
      deleting: '删除中…',
      cancel: '取消',
      save: '保存',
      saving: '保存中…',
      projectLabel: '项目',
      loadingProjects: '正在加载项目…',
      loading: '正在加载记忆…',
      loadFailed: '加载记忆失败',
      retry: '重试',
      noProjects: '还没有项目记忆。会话保存项目记忆后会出现在这里。',
      emptyGlobal: '还没有全局记忆。可以在对话里说“记住……”，或在这里新建。',
      emptyProject: '这个项目还没有记忆。可以在项目会话里说“记住……”，或在这里新建。',
      emptySearch: '没有匹配搜索的记忆。',
      newTitle: '新建记忆',
      editTitle: '编辑记忆',
      fieldTitle: '标题',
      fieldContent: '内容',
      fieldTags: '标签（用逗号分隔）',
      formRequired: '标题和内容不能为空。',
      projectRequired: '请先选择项目。',
      saved: '记忆已保存。',
      deleted: '记忆已删除。',
      scopeGlobal: '全局记忆',
      scopeProject: '项目记忆',
      savingTo: '保存到',
      networkError: '无法连接记忆服务。',
      unknownError: '操作失败。',
      deleteFailed: '删除失败',
      saveFailed: '保存失败',
      unsavedChanges: '有未保存的修改。放弃这些修改吗？',
      discardChanges: '放弃修改',
      keepEditing: '继续编辑',
      tagsLimit: '最多 20 个标签。',
      tagLength: '每个标签最多 40 个字符。',
      invalidInput: '输入无效，请检查标题、内容和标签。',
      invalidProject: '项目无效。',
      invalidScope: '记忆范围无效。',
      unknownProject: '项目不存在或已被移除。',
      memoryNotFound: '记忆不存在，可能已被删除。',
      memoryLimit: '该范围的记忆数量已达上限。',
      bodyTooLarge: '内容过长，请缩短后重试。',
      storeError: '记忆存储出错，请检查存储文件。',
      internalError: '记忆服务内部错误。',
      unauthorized: '登录状态已失效，请刷新页面后重试。',
      badResponse: '记忆服务返回了无法识别的响应。',
      serverError: '记忆服务暂时不可用。',
      invalidRequest: '请求无效。',
    };
    const en = {
      nav: 'Memory',
      title: 'Memory',
      subtitle: 'Global and per-project long-term memory',
      tabGlobal: 'Global',
      tabProject: 'Project',
      search: 'Search memories',
      newButton: 'New memory',
      editButton: 'Edit',
      deleteButton: 'Delete',
      confirmDelete: 'Confirm delete',
      deleting: 'Deleting…',
      cancel: 'Cancel',
      save: 'Save',
      saving: 'Saving…',
      projectLabel: 'Project',
      loadingProjects: 'Loading projects…',
      loading: 'Loading memories…',
      loadFailed: 'Could not load memories',
      retry: 'Retry',
      noProjects: 'No projects yet. Project memories appear when a session saves one.',
      emptyGlobal: 'No global memories yet. Use “Remember…” in a conversation, or create one here.',
      emptyProject: 'No memories for this project yet. Use “Remember…” in a project session, or create one here.',
      emptySearch: 'No memories match your search.',
      newTitle: 'New memory',
      editTitle: 'Edit memory',
      fieldTitle: 'Title',
      fieldContent: 'Content',
      fieldTags: 'Tags (comma-separated)',
      formRequired: 'Title and content are required.',
      projectRequired: 'Select a project first.',
      saved: 'Memory saved.',
      deleted: 'Memory deleted.',
      scopeGlobal: 'Global memory',
      scopeProject: 'Project memory',
      savingTo: 'Saving to',
      networkError: 'Could not reach the memory service.',
      unknownError: 'The operation failed.',
      deleteFailed: 'Delete failed',
      saveFailed: 'Save failed',
      unsavedChanges: 'You have unsaved changes. Discard them?',
      discardChanges: 'Discard changes',
      keepEditing: 'Keep editing',
      tagsLimit: 'At most 20 tags are allowed.',
      tagLength: 'Each tag must be at most 40 characters.',
      invalidInput: 'The input is invalid. Check the title, content, and tags.',
      invalidProject: 'The project is invalid.',
      invalidScope: 'The memory scope is invalid.',
      unknownProject: 'The project does not exist or was removed.',
      memoryNotFound: 'The memory does not exist; it may have been deleted.',
      memoryLimit: 'This scope already holds the maximum number of memories.',
      bodyTooLarge: 'The content is too large. Shorten it and try again.',
      storeError: 'The memory store could not be read or written.',
      internalError: 'The memory service hit an internal error.',
      unauthorized: 'Your session has expired. Refresh the page and try again.',
      badResponse: 'The memory service returned an unrecognized response.',
      serverError: 'The memory service is temporarily unavailable.',
      invalidRequest: 'The request is invalid.',
    };
    const fallback = en;

    const ERROR_KEYS = {
      __network__: 'networkError',
      __unauthorized__: 'unauthorized',
      __bad_response__: 'badResponse',
      __server_error__: 'serverError',
      __unknown__: 'unknownError',
      __save_failed__: 'saveFailed',
      __delete_failed__: 'deleteFailed',
      ui_required: 'formRequired',
      ui_project_required: 'projectRequired',
      ui_tags_limit: 'tagsLimit',
      ui_tag_length: 'tagLength',
      invalid_input: 'invalidInput',
      invalid_project: 'invalidProject',
      invalid_scope: 'invalidScope',
      unknown_project: 'unknownProject',
      memory_not_found: 'memoryNotFound',
      memory_limit: 'memoryLimit',
      body_too_large: 'bodyTooLarge',
      store_corrupt: 'storeError',
      store_read_failed: 'storeError',
      store_write_failed: 'storeError',
      project_mismatch: 'storeError',
      internal_error: 'internalError',
      invalid_body: 'invalidRequest',
      invalid_action: 'invalidRequest',
      method_not_allowed: 'invalidRequest',
    };

    function codedError(code, message) {
      const error = new Error(message || code);
      error.code = code;
      return error;
    }

    function describeError(error, t) {
      if (error === null || error === undefined) return '';
      const code = typeof error === 'object' && typeof error.code === 'string' ? error.code : '';
      const key = ERROR_KEYS[code];
      return key === undefined ? t('unknownError') : t(key);
    }

    async function requestJson(url, init) {
      let response;
      try {
        response = await fetch(url, init);
      } catch {
        throw new Error('__network__');
      }
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      if (data === null) {
        if (response.status === 401 || response.status === 403) throw codedError('__unauthorized__');
        throw codedError(response.status >= 500 ? '__server_error__' : '__bad_response__');
      }
      if (!response.ok || data.ok === false) {
        const code = typeof data.code === 'string' && data.code !== ''
          ? data.code
          : (response.status === 401 || response.status === 403 ? '__unauthorized__' : '__unknown__');
        throw codedError(code, typeof data.message === 'string' ? data.message : '');
      }
      return data;
    }

    function getJson(params) {
      const query = new URLSearchParams(params).toString();
      return requestJson(query === '' ? API : `${API}?${query}`, {
        method: 'GET',
        headers: { accept: 'application/json' },
      });
    }

    function postJson(body) {
      return requestJson(API, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    }

    function formatWhen(value) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      return date.toLocaleString();
    }

    function projectLabelOf(project) {
      if (project === undefined || project === null) return '';
      const title = typeof project.title === 'string' ? project.title : '';
      const pathValue = typeof project.path === 'string' ? project.path : '';
      if (title === '') return pathValue;
      if (pathValue === '' || title === pathValue) return title;
      return `${title} — ${pathValue}`;
    }

    function snapshotEditor(title, content, tags) {
      return `${title}\n${content}\n${tags}`;
    }

    function isEditorDirty(editor) {
      return editor !== null && snapshotEditor(editor.title, editor.content, editor.tags) !== editor.initial;
    }

    function codepointLength(value) {
      return Array.from(String(value)).length;
    }

    const buttonStyle = {
      font: 'inherit',
      fontSize: 13,
      lineHeight: '18px',
      padding: '6px 12px',
      borderRadius: 8,
      border: '1px solid var(--dsw-alias-border-l2)',
      background: 'var(--dsw-alias-bg-layer-1)',
      color: 'var(--dsw-alias-label-primary)',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    };
    const primaryStyle = {
      ...buttonStyle,
      borderColor: 'var(--dsw-alias-brand-primary)',
      color: 'var(--dsw-alias-brand-primary)',
      background: 'transparent',
    };
    const dangerStyle = {
      ...buttonStyle,
      borderColor: 'var(--dsw-alias-state-error-primary)',
      color: 'var(--dsw-alias-state-error-primary)',
      background: 'transparent',
    };
    const disabledStyle = { opacity: 0.5, cursor: 'default' };
    const inputStyle = {
      font: 'inherit',
      fontSize: 13,
      lineHeight: '20px',
      padding: '8px 10px',
      borderRadius: 8,
      border: '1px solid var(--dsw-alias-border-l2)',
      background: 'var(--dsw-alias-bg-base)',
      color: 'var(--dsw-alias-label-primary)',
      boxSizing: 'border-box',
      width: '100%',
    };
    const styles = {
      root: {
        height: '100%',
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        boxSizing: 'border-box',
      },
      inner: {
        maxWidth: 880,
        width: '100%',
        minWidth: 0,
        margin: '0 auto',
        padding: '24px 28px 40px',
        boxSizing: 'border-box',
      },
      header: { marginBottom: 16 },
      title: { margin: 0, fontSize: 20, lineHeight: '28px', fontWeight: 600 },
      subtitle: {
        margin: '4px 0 0',
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      tabRow: {
        display: 'flex',
        gap: 2,
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
        marginBottom: 16,
      },
      tabButton: {
        font: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
        padding: '8px 12px',
        border: 0,
        borderBottom: '2px solid transparent',
        marginBottom: -1,
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        cursor: 'pointer',
      },
      tabButtonActive: {
        color: 'var(--dsw-alias-label-primary)',
        borderBottomColor: 'var(--dsw-alias-brand-primary)',
      },
      controls: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        marginBottom: 14,
      },
      searchInput: { ...inputStyle, flex: '1 1 220px', width: 'auto', minWidth: 0 },
      projectSelect: { ...inputStyle, flex: '0 1 320px', width: 'auto', minWidth: 0 },
      controlsHint: {
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
        flex: '1 1 220px',
      },
      projectErrorRow: {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        flex: '1 1 260px',
        minWidth: 0,
      },
      banner: {
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-layer-1)',
        borderRadius: 8,
        padding: '8px 10px',
        fontSize: 13,
        lineHeight: '20px',
        marginBottom: 12,
      },
      errorBanner: {
        borderColor: 'var(--dsw-alias-state-error-primary)',
        color: 'var(--dsw-alias-state-error-primary)',
      },
      successBanner: {
        borderColor: 'var(--dsw-alias-state-success-primary)',
        color: 'var(--dsw-alias-state-success-primary)',
      },
      warnBanner: {
        borderColor: 'var(--dsw-alias-state-warn-primary)',
        color: 'var(--dsw-alias-state-warn-primary)',
      },
      editor: {
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-layer-1)',
        borderRadius: 10,
        padding: 16,
        marginBottom: 16,
      },
      editorHeader: {
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 12,
      },
      editorTitle: { fontSize: 14, lineHeight: '20px', fontWeight: 600 },
      editorScope: { fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-secondary)' },
      field: { marginBottom: 12 },
      fieldLabel: {
        display: 'block',
        fontSize: 13,
        lineHeight: '18px',
        marginBottom: 6,
        color: 'var(--dsw-alias-label-primary)',
      },
      fieldHint: {
        marginTop: 4,
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      editorFooter: {
        display: 'flex',
        justifyContent: 'flex-end',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 4,
      },
      card: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        borderRadius: 10,
        padding: '12px 14px',
        marginBottom: 10,
      },
      cardHeader: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
      },
      cardTitle: {
        margin: 0,
        fontSize: 14,
        lineHeight: '20px',
        fontWeight: 600,
        wordBreak: 'break-word',
      },
      tagRow: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 },
      chip: {
        fontSize: 12,
        lineHeight: '18px',
        padding: '2px 8px',
        borderRadius: 999,
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-secondary)',
        maxWidth: '100%',
        overflowWrap: 'anywhere',
      },
      excerpt: {
        marginTop: 8,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
        display: '-webkit-box',
        WebkitLineClamp: 4,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      },
      meta: {
        marginTop: 8,
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      actions: { display: 'flex', alignItems: 'center', gap: 6, flex: '0 0 auto' },
      emptyText: {
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
        padding: '20px 0',
      },
    };

    function MemoryIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 18;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 36 36',
        fill: 'none',
        'aria-hidden': 'true',
        style: { display: 'block' },
      },
      h('path', {
        d: 'M8 20.5 18 25.5 28 20.5',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        opacity: 0.55,
      }),
      h('path', {
        d: 'M8 15.5 18 20.5 28 15.5',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        opacity: 0.8,
      }),
      h('rect', { x: 10.5, y: 6.5, width: 15, height: 9, rx: 2.5, fill: 'currentColor' }),
      h('circle', { cx: 14, cy: 11, r: 1.2, fill: 'var(--dsw-alias-bg-base)' }),
      h('path', {
        d: 'M16.5 11h5',
        stroke: 'var(--dsw-alias-bg-base)',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
      }));
    }

    function MemoryPanel(props) {
      const t = typeof props?.t === 'function'
        ? props.t
        : key => (fallback[key] ?? zh[key] ?? key);
      const [layer, setLayer] = React.useState('global');
      const [projects, setProjects] = React.useState([]);
      const [globalCount, setGlobalCount] = React.useState(0);
      const [projectsLoading, setProjectsLoading] = React.useState(true);
      const [projectsError, setProjectsError] = React.useState(null);
      const [selectedProject, setSelectedProject] = React.useState('');
      const [entries, setEntries] = React.useState([]);
      const [entriesLoading, setEntriesLoading] = React.useState(true);
      const [entriesError, setEntriesError] = React.useState(null);
      const [search, setSearch] = React.useState('');
      const [editor, setEditor] = React.useState(null);
      const [saving, setSaving] = React.useState(false);
      const [editorError, setEditorError] = React.useState(null);
      const [discardConfirm, setDiscardConfirm] = React.useState(false);
      const [confirmingId, setConfirmingId] = React.useState('');
      const [deletingId, setDeletingId] = React.useState('');
      const [actionError, setActionError] = React.useState(null);
      const [notice, setNotice] = React.useState('');
      const [reloadToken, setReloadToken] = React.useState(0);
      const savingRef = React.useRef(false);
      const deletingRef = React.useRef(false);
      const editorTitleRef = React.useRef(null);
      const confirmButtonRef = React.useRef(null);
      const newButtonRef = React.useRef(null);
      const keepButtonRef = React.useRef(null);
      const editorOpen = editor !== null;

      React.useEffect(() => {
        let cancelled = false;
        setProjectsLoading(true);
        setProjectsError(null);
        getJson({}).then(data => {
          if (cancelled) return;
          const next = Array.isArray(data.projects) ? data.projects : [];
          setProjects(next);
          setGlobalCount(typeof data.globalCount === 'number' ? data.globalCount : 0);
          setSelectedProject(current => {
            if (current !== '' && next.some(project => project.key === current)) return current;
            return next.length > 0 && typeof next[0].key === 'string' ? next[0].key : '';
          });
        }).catch(error => {
          if (!cancelled) setProjectsError(error instanceof Error ? error : codedError('__unknown__'));
        }).finally(() => {
          if (!cancelled) setProjectsLoading(false);
        });
        return () => { cancelled = true; };
      }, [reloadToken]);

      React.useEffect(() => {
        let cancelled = false;
        if (layer === 'project' && selectedProject === '') {
          setEntries([]);
          setEntriesLoading(false);
          setEntriesError(null);
          return () => { cancelled = true; };
        }
        setEntriesLoading(true);
        setEntriesError(null);
        const params = { scope: layer };
        if (layer === 'project') params.project = selectedProject;
        getJson(params).then(data => {
          if (!cancelled) setEntries(Array.isArray(data.entries) ? data.entries : []);
        }).catch(error => {
          if (!cancelled) {
            setEntries([]);
            setEntriesError(error instanceof Error ? error : codedError('__unknown__'));
          }
        }).finally(() => {
          if (!cancelled) setEntriesLoading(false);
        });
        return () => { cancelled = true; };
      }, [layer, selectedProject, reloadToken]);

      React.useEffect(() => {
        if (editorOpen && editorTitleRef.current !== null) editorTitleRef.current.focus();
      }, [editorOpen]);

      React.useEffect(() => {
        if (confirmingId !== '' && confirmButtonRef.current !== null) confirmButtonRef.current.focus();
      }, [confirmingId]);

      React.useEffect(() => {
        if (discardConfirm && keepButtonRef.current !== null) keepButtonRef.current.focus();
      }, [discardConfirm]);

      React.useEffect(() => {
        if (notice === '') return undefined;
        const timer = setTimeout(() => setNotice(''), 5000);
        return () => clearTimeout(timer);
      }, [notice]);

      React.useEffect(() => {
        if (editor === null && confirmingId === '') return undefined;
        function onKeyDown(event) {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          if (editor !== null) {
            if (savingRef.current) return;
            event.preventDefault();
            event.stopPropagation();
            if (discardConfirm) {
              keepEditing();
            } else if (isEditorDirty(editor)) {
              setDiscardConfirm(true);
            } else {
              closeEditorHard();
            }
            return;
          }
          if (confirmingId !== '' && !deletingRef.current) {
            event.preventDefault();
            event.stopPropagation();
            setConfirmingId('');
          }
        }
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
      }, [editor, confirmingId, discardConfirm]);

      const filtered = React.useMemo(() => {
        const query = search.trim().toLowerCase();
        if (query === '') return entries;
        return entries.filter(entry => {
          const tags = Array.isArray(entry.tags) ? entry.tags.join(' ') : '';
          return `${entry.title}\n${tags}\n${entry.content}`.toLowerCase().includes(query);
        });
      }, [entries, search]);
      const projectMissing = projects.length === 0;
      const newDisabled = saving || editor !== null || deletingId !== ''
        || (layer === 'project' && (projectsLoading || projectsError !== null || selectedProject === '' || projectMissing));
      const controlsLocked = editor !== null || saving || deletingId !== '';

      function resetTransient() {
        setEditor(null);
        setEditorError(null);
        setDiscardConfirm(false);
        setConfirmingId('');
        setActionError(null);
        setNotice('');
      }

      function selectLayer(next) {
        if (next === layer || saving || deletingId !== '' || editor !== null) return;
        resetTransient();
        setLayer(next);
      }

      function selectProject(key) {
        if (key === selectedProject || saving || deletingId !== '' || editor !== null) return;
        resetTransient();
        setSelectedProject(key);
      }

      function refresh() {
        setReloadToken(value => value + 1);
      }

      function focusNewButton() {
        setTimeout(() => {
          if (newButtonRef.current !== null) newButtonRef.current.focus();
        }, 0);
      }

      function closeEditorHard() {
        setEditor(null);
        setEditorError(null);
        setDiscardConfirm(false);
        focusNewButton();
      }

      function requestCloseEditor() {
        if (savingRef.current) return;
        if (editor !== null && isEditorDirty(editor)) {
          setDiscardConfirm(true);
          return;
        }
        closeEditorHard();
      }

      function keepEditing() {
        setDiscardConfirm(false);
        setTimeout(() => {
          if (editorTitleRef.current !== null) editorTitleRef.current.focus();
        }, 0);
      }

      function discardEditor() {
        closeEditorHard();
      }

      function openNew() {
        if (newDisabled) return;
        resetTransient();
        setEditor({
          id: '',
          title: '',
          content: '',
          tags: '',
          initial: snapshotEditor('', '', ''),
          layer,
          projectKey: selectedProject,
        });
      }

      function openEdit(entry) {
        if (saving || deletingId !== '' || editor !== null) return;
        const tags = Array.isArray(entry.tags) ? entry.tags.join(', ') : '';
        resetTransient();
        setEditor({
          id: entry.id,
          title: entry.title,
          content: entry.content,
          tags,
          initial: snapshotEditor(entry.title, entry.content, tags),
          layer,
          projectKey: selectedProject,
        });
      }

      function updateEditor(field, value) {
        setEditor(current => (current === null ? current : { ...current, [field]: value }));
      }

      async function saveEditor() {
        if (editor === null || savingRef.current) return;
        const scope = editor.layer;
        const projectKey = scope === 'project' ? editor.projectKey : undefined;
        if (scope === 'project' && projectKey === '') {
          setEditorError(codedError('ui_project_required'));
          return;
        }
        const title = editor.title.trim();
        const content = editor.content.trim();
        if (title === '' || content === '') {
          setEditorError(codedError('ui_required'));
          return;
        }
        const tags = editor.tags.split(/[,，]/).map(tag => tag.trim()).filter(Boolean);
        const uniqueTags = [];
        const seenTags = new Set();
        for (const tag of tags) {
          const key = tag.toLowerCase();
          if (seenTags.has(key)) continue;
          seenTags.add(key);
          uniqueTags.push(tag);
        }
        if (uniqueTags.length > 20) {
          setEditorError(codedError('ui_tags_limit'));
          return;
        }
        if (uniqueTags.some(tag => codepointLength(tag) > 40)) {
          setEditorError(codedError('ui_tag_length'));
          return;
        }
        savingRef.current = true;
        setSaving(true);
        setEditorError(null);
        try {
          const body = { action: 'save', scope, title, content, tags: uniqueTags };
          if (editor.id !== '') body.id = editor.id;
          if (projectKey !== undefined) body.project = projectKey;
          await postJson(body);
          setEditor(null);
          setDiscardConfirm(false);
          setNotice('saved');
          setActionError(null);
          setSearch('');
          refresh();
          focusNewButton();
        } catch (error) {
          setEditorError(error instanceof Error ? error : codedError('__save_failed__'));
        } finally {
          savingRef.current = false;
          setSaving(false);
        }
      }

      async function deleteEntry(id) {
        if (deletingRef.current) return;
        deletingRef.current = true;
        setDeletingId(id);
        setActionError(null);
        setNotice('');
        try {
          const body = { action: 'delete', scope: layer, id };
          if (layer === 'project') body.project = selectedProject;
          await postJson(body);
          setConfirmingId('');
          setNotice('deleted');
          refresh();
          focusNewButton();
        } catch (error) {
          if (error instanceof Error && error.code === 'memory_not_found') {
            setConfirmingId('');
            setNotice('deleted');
            refresh();
            focusNewButton();
          } else {
            setActionError(error instanceof Error ? error : codedError('__delete_failed__'));
          }
        } finally {
          deletingRef.current = false;
          setDeletingId('');
        }
      }

      function renderEditor() {
        const titleKey = editor.id === '' ? 'newTitle' : 'editTitle';
        const editorProject = projects.find(project => project.key === editor.projectKey) || null;
        const scopeText = editor.layer === 'global'
          ? t('scopeGlobal')
          : `${t('scopeProject')}${editorProject !== null ? ` · ${projectLabelOf(editorProject)}` : (editor.projectKey !== '' ? ` · ${editor.projectKey}` : '')}`;
        const locked = saving || discardConfirm;
        const fieldStyle = { ...inputStyle, ...(locked ? disabledStyle : null) };
        const footer = discardConfirm
          ? [
              h('button', {
                key: 'discard',
                type: 'button',
                style: dangerStyle,
                onClick: discardEditor,
              }, t('discardChanges')),
              h('button', {
                key: 'keep',
                ref: keepButtonRef,
                type: 'button',
                style: primaryStyle,
                onClick: keepEditing,
              }, t('keepEditing')),
            ]
          : [
              h('button', {
                key: 'cancel',
                type: 'button',
                style: buttonStyle,
                disabled: saving,
                onClick: requestCloseEditor,
              }, t('cancel')),
              h('button', {
                key: 'save',
                type: 'button',
                style: { ...primaryStyle, ...(saving ? disabledStyle : null) },
                disabled: saving,
                onClick: saveEditor,
              }, saving ? t('saving') : t('save')),
            ];
        return h('section', {
          style: styles.editor,
          'aria-label': t(titleKey),
        },
        h('div', { style: styles.editorHeader },
          h('div', { style: styles.editorTitle }, t(titleKey)),
          h('div', { style: styles.editorScope }, `${t('savingTo')}: ${scopeText}`),
        ),
        h('div', { style: styles.field },
          h('label', {
            htmlFor: 'layered-memory-editor-title',
            style: styles.fieldLabel,
          }, t('fieldTitle')),
          h('input', {
            ref: editorTitleRef,
            id: 'layered-memory-editor-title',
            type: 'text',
            style: fieldStyle,
            value: editor.title,
            maxLength: 120,
            disabled: locked,
            onChange: event => updateEditor('title', event.target.value),
          }),
        ),
        h('div', { style: styles.field },
          h('label', {
            htmlFor: 'layered-memory-editor-content',
            style: styles.fieldLabel,
          }, t('fieldContent')),
          h('textarea', {
            id: 'layered-memory-editor-content',
            rows: 6,
            style: { ...fieldStyle, resize: 'vertical' },
            value: editor.content,
            maxLength: 8000,
            disabled: locked,
            onChange: event => updateEditor('content', event.target.value),
          }),
        ),
        h('div', { style: styles.field },
          h('label', {
            htmlFor: 'layered-memory-editor-tags',
            style: styles.fieldLabel,
          }, t('fieldTags')),
          h('input', {
            id: 'layered-memory-editor-tags',
            type: 'text',
            style: fieldStyle,
            value: editor.tags,
            maxLength: 1000,
            disabled: locked,
            onChange: event => updateEditor('tags', event.target.value),
          }),
        ),
        editorError !== null
          ? h('div', {
              role: 'alert',
              style: { ...styles.banner, ...styles.errorBanner },
            }, describeError(editorError, t))
          : null,
        discardConfirm
          ? h('div', {
              role: 'alert',
              style: { ...styles.banner, ...styles.warnBanner },
            }, t('unsavedChanges'))
          : null,
        h('div', { style: styles.editorFooter }, footer));
      }

      function renderEntry(entry) {
        const confirming = confirmingId === entry.id;
        const busy = deletingId === entry.id;
        const actionsLocked = saving || editor !== null || deletingId !== '';
        const editLabel = `${t('editButton')}: ${entry.title}`;
        const deleteLabel = `${t('deleteButton')}: ${entry.title}`;
        const confirmLabel = `${t('confirmDelete')}: ${entry.title}`;
        return h('article', {
          key: entry.id,
          style: styles.card,
          'data-memory-id': entry.id,
        },
        h('div', { style: styles.cardHeader },
          h('div', { style: { minWidth: 0, flex: '1 1 auto' } },
            h('h2', { style: styles.cardTitle }, entry.title),
            Array.isArray(entry.tags) && entry.tags.length > 0
              ? h('div', { style: styles.tagRow },
                  entry.tags.map(tag => h('span', { key: tag, style: styles.chip }, tag)))
              : null,
          ),
          h('div', { style: styles.actions },
            confirming
              ? [
                  h('button', {
                    key: 'confirm',
                    ref: confirmButtonRef,
                    type: 'button',
                    style: { ...dangerStyle, ...(busy ? disabledStyle : null) },
                    disabled: busy,
                    'aria-label': confirmLabel,
                    onClick: () => deleteEntry(entry.id),
                  }, busy ? t('deleting') : t('confirmDelete')),
                  h('button', {
                    key: 'cancel',
                    type: 'button',
                    style: buttonStyle,
                    disabled: busy,
                    onClick: () => setConfirmingId(''),
                  }, t('cancel')),
                ]
              : [
                  h('button', {
                    key: 'edit',
                    type: 'button',
                    style: { ...buttonStyle, ...(actionsLocked ? disabledStyle : null) },
                    disabled: actionsLocked,
                    'aria-label': editLabel,
                    onClick: () => openEdit(entry),
                  }, t('editButton')),
                  h('button', {
                    key: 'delete',
                    type: 'button',
                    style: { ...dangerStyle, ...(actionsLocked ? disabledStyle : null) },
                    disabled: actionsLocked,
                    'aria-label': deleteLabel,
                    onClick: () => {
                      setConfirmingId(entry.id);
                      setActionError(null);
                    },
                  }, t('deleteButton')),
                ],
          ),
        ),
        h('div', { style: styles.excerpt }, entry.content),
        h('div', { style: styles.meta }, formatWhen(entry.updatedAt)));
      }

      let projectControl = null;
      if (layer === 'project') {
        if (projectsLoading) {
          projectControl = h('span', { style: styles.controlsHint, role: 'status' }, t('loadingProjects'));
        } else if (projectsError !== null) {
          projectControl = h('div', { style: styles.projectErrorRow },
            h('span', { style: styles.controlsHint, role: 'alert' },
              `${t('loadFailed')}: ${describeError(projectsError, t)}`),
            h('button', { type: 'button', style: buttonStyle, onClick: refresh }, t('retry')));
        } else if (projectMissing) {
          projectControl = h('span', { style: styles.controlsHint }, t('noProjects'));
        } else {
          projectControl = h('select', {
            style: { ...styles.projectSelect, ...(controlsLocked ? disabledStyle : null) },
            'aria-label': t('projectLabel'),
            value: selectedProject,
            disabled: controlsLocked,
            onChange: event => selectProject(event.target.value),
          },
          projects.map(project => h('option', { key: project.key, value: project.key }, projectLabelOf(project))));
        }
      }

      let entriesContent = null;
      if (layer === 'project' && projectsLoading) {
        entriesContent = h('div', { style: styles.emptyText, role: 'status' }, t('loadingProjects'));
      } else if (entriesLoading) {
        entriesContent = h('div', { style: styles.emptyText, role: 'status' }, t('loading'));
      } else if (entriesError !== null) {
        entriesContent = h('div', {
          role: 'alert',
          style: { ...styles.banner, ...styles.errorBanner },
        },
        h('div', null, `${t('loadFailed')}: ${describeError(entriesError, t)}`),
        h('button', {
          type: 'button',
          style: { ...buttonStyle, marginTop: 8 },
          onClick: refresh,
        }, t('retry')));
      } else if (layer === 'project' && selectedProject === '' && projectsError !== null) {
        entriesContent = null;
      } else if (filtered.length === 0) {
        let emptyKey = 'emptyGlobal';
        if (search.trim() !== '') emptyKey = 'emptySearch';
        else if (layer === 'project') {
          emptyKey = selectedProject === '' && projectMissing ? 'noProjects' : 'emptyProject';
        }
        entriesContent = h('div', { style: styles.emptyText }, t(emptyKey));
      } else {
        entriesContent = h('div', null, filtered.map(renderEntry));
      }

      return h('div', {
        style: styles.root,
        'data-layered-memory-panel': 'true',
      },
      h('div', { style: styles.inner },
        h('header', { style: styles.header },
          h('h1', { style: styles.title }, t('title')),
          h('p', { style: styles.subtitle }, t('subtitle')),
        ),
        h('div', { style: styles.tabRow, role: 'group', 'aria-label': t('title') },
          h('button', {
            type: 'button',
            'aria-pressed': layer === 'global',
            'data-layer': 'global',
            disabled: controlsLocked,
            style: {
              ...styles.tabButton,
              ...(layer === 'global' ? styles.tabButtonActive : null),
              ...(controlsLocked ? disabledStyle : null),
            },
            onClick: () => selectLayer('global'),
          }, projectsLoading || projectsError !== null ? t('tabGlobal') : `${t('tabGlobal')} (${globalCount})`),
          h('button', {
            type: 'button',
            'aria-pressed': layer === 'project',
            'data-layer': 'project',
            disabled: controlsLocked,
            style: {
              ...styles.tabButton,
              ...(layer === 'project' ? styles.tabButtonActive : null),
              ...(controlsLocked ? disabledStyle : null),
            },
            onClick: () => selectLayer('project'),
          }, t('tabProject')),
        ),
        h('div', { style: styles.controls },
          projectControl,
          h('input', {
            type: 'search',
            style: styles.searchInput,
            value: search,
            placeholder: t('search'),
            'aria-label': t('search'),
            onChange: event => setSearch(event.target.value),
          }),
          h('button', {
            ref: newButtonRef,
            type: 'button',
            style: { ...primaryStyle, ...(newDisabled ? disabledStyle : null) },
            disabled: newDisabled,
            onClick: openNew,
          }, t('newButton')),
        ),
        notice !== ''
          ? h('div', {
              role: 'status',
              style: { ...styles.banner, ...styles.successBanner },
            }, t(notice))
          : null,
        actionError !== null
          ? h('div', {
              role: 'alert',
              style: { ...styles.banner, ...styles.errorBanner },
            }, describeError(actionError, t))
          : null,
        editor !== null ? renderEditor() : null,
        h('div', {
          id: 'layered-memory-entries',
          'aria-busy': entriesLoading || (layer === 'project' && (projectsLoading || projectsError !== null)),
        }, entriesContent),
      ));
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'layered-memory: locale');
        const t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'layered-memory',
          order: 30,
          label: () => t('nav'),
          locale: NS,
        }, MemoryIcon)), 'layered-memory: sidebar entry');
        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'layered-memory',
          locale: NS,
        }, MemoryPanel)), 'layered-memory: main panel');
      },
    };
  },
});
