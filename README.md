<p align="center"><img src="./icon.svg" width="88" alt="Layered memory plugin icon"></p>

# DSH 分层记忆（Layered Memory）

给 **DeepSeek Harness（DSH）** 使用的社区插件：为 Agent 提供跨会话的长期记忆，并把长期记忆分成两层——所有项目共享的**全局记忆**和按项目隔离的**项目记忆**。

> 这是一个非官方社区插件，与 DeepSeek 官方没有隶属关系。

- GitHub 仓库：<https://github.com/Miss-Mr/dsh-layered-memory>
- 下载最新 Release：<https://github.com/Miss-Mr/dsh-layered-memory/releases/latest>
- 问题反馈：<https://github.com/Miss-Mr/dsh-layered-memory/issues>

## 项目介绍

这个插件想解决的需求是：让 Agent 在新的会话里仍然记得用户的长期偏好、约定，以及某个项目里反复用到的信息。

记忆分为两层：

- **全局记忆**：所有会话、所有项目共享，例如“默认用简体中文回复”。
- **项目记忆**：只对当前项目生效、项目内会话共享，例如“这个仓库的测试命令是 `pnpm test`”。

模型按内容归属写入对应层级：跟当前项目强相关的写项目记忆，跨项目通用的写全局记忆。当某条项目记忆也适合全局复用时，模型可以读取它、改写成全局记忆，再视需要删除原项目条目。

实现上，每次组装提示词时会自动注入“全局记忆 + 当前项目记忆”的索引；模型需要时再按 id 读取全文。写入由模型主动触发，不会自动总结对话。

## 功能

- 两层长期记忆：全局记忆 + 按项目隔离的项目记忆；
- 提示词自动注入两层的记忆索引（层级、id、标题、标签、摘要）；
- 三个模型工具：
  - `memory_remember(scope, title, content, tags?, id?)`：在 `global` 或 `project` 范围新建/更新一条记忆；
  - `memory_read(id?, query?)`：按 id 读取全文，或按关键词在全局与当前项目中做字面检索；
  - `memory_forget(id)`：删除全局或当前项目中的一条记忆；
- 在 Web GUI 左侧栏添加「记忆 / Memory」面板：切换全局/项目、选择项目、搜索、新建、编辑、删除；
- 所有记忆保存在本地明文 JSON 中，不依赖向量数据库或外部服务；
- 不修改 DSH 的安装目录或 `app.asar`。

## 运行要求

| 项目 | 要求 |
|---|---|
| 应用 | **DSH 0.3.x**，已在 `0.3.0-rc.2` 上测试 |
| 平台 | Windows 已实测；macOS / Linux 理论可用但未验证 |
| 管理面板 | 需要 DSH Web GUI（普通 CLI/SDK 环境不显示面板） |
| 外部服务 | 不需要；记忆保存在本机 |

`package.json` 中的 DSH 版本范围为 `^0.3.0-rc.2`。

## 安装

### 方式一：从 GitHub 安装（推荐）

1. 打开 DSH，在左侧进入 **插件 / Plugins**。
2. 点击 **添加插件 / Add plugin**。
3. 填入本仓库地址：

   ```text
   https://github.com/Miss-Mr/dsh-layered-memory
   ```

   如果界面要求 pnpm 风格的地址，可以试：

   ```text
   github:Miss-Mr/dsh-layered-memory
   ```

4. 安装并启用 **分层记忆**。
5. 如果左侧没有立即出现 **记忆**，重启一次 DSH 或刷新页面。

> DSH 在安装 GitHub 地址前会快速检查仓库连通性。如果当前网络访问 GitHub 很慢或受限，请改用方式二。

### 方式二：下载 Release ZIP（离线/本地安装）

1. 打开 [Releases](<https://github.com/Miss-Mr/dsh-layered-memory/releases/latest>)，下载 `dsh-layered-memory-<版本>.zip`（当前为 1.0.0）；也可以在 GitHub 仓库页面点击 **Code → Download ZIP**。
2. 解压，得到包含 `package.json` 的目录（Release ZIP 的顶层目录是 `dsh-layered-memory/`）。
3. 在 DSH 的 **插件 → 添加插件** 中选择这个包含 `package.json` 的目录。
4. 安装并启用插件；没有出现 **记忆** 时重启 DSH 或刷新页面。

### 方式三：克隆仓库后从本地目录安装

```bash
git clone https://github.com/Miss-Mr/dsh-layered-memory.git
```

然后在 DSH 的 **插件 → 添加插件** 中，选择克隆后包含 `package.json` 的目录。

安装插件**不需要**修改 DSH 的安装目录或 `app.asar`。

## 使用

### 在对话里使用

- 直接说“记住……”；或由模型判断某条稳定信息值得长期保留时调用工具。不会自动总结对话，也不会每轮自动提取。
- 想写入全局记忆，可以说“把这条放进全局记忆”；工具会按你的意思选择 `global`。
- 想删除某条记忆，可以说“忘掉……”，或用管理面板删除。
- 想把一条项目记忆升级为全局记忆，可以说“把这条项目记忆改写到全局记忆”。模型会读取它、改写后以 `global` 范围保存，并可删除原项目条目。

### 在「记忆」面板里使用

点击左侧栏的 **记忆**（英文界面为 **Memory**）：

- **全局**：查看/管理所有会话共享的记忆；
- **项目**：先选择项目，再查看/管理该项目的记忆；
- 支持搜索、新建、编辑、删除；删除前会要求确认；
- 编辑未保存时，切换层级/项目的控件会被禁用；取消编辑时会确认是否放弃草稿，避免误丢内容。

面板中的项目列表来自 DSH 已登记的工作区，以及已经保存过项目记忆的项目路径。

## 数据位置与隐私

- 全局：`$DSH_HOME/memory/global.json`
- 项目：`$DSH_HOME/memory/projects/<项目路径哈希>.json`
- 在 Windows 上默认 `$DSH_HOME` 为 `%USERPROFILE%\.dsh`。
- 所有记忆都是**本地明文 JSON**；插件不做加密、跨设备同步或多用户隔离。
- 工具描述与提示词中会提醒模型不要保存密码、令牌、密钥等敏感信息；请不要在记忆中存放敏感内容。
- 模型工具只能访问全局和**当前项目**的记忆；其他项目的记忆只能通过管理面板管理。
- 记忆只对 DSH Agent 会话生效。左侧 Chat 面板中嵌入的 DeepSeek 网页版聊天（如已安装对应插件）是独立网页，不共享本插件的工具与提示词。
- 停用或卸载插件后，工具、提示词索引与面板会停止，但已保存的记忆文件保留；重新启用后继续使用。要彻底清除，可在停止 DSH 后手动删除 `$DSH_HOME/memory` 下相应文件。

## 限制

- 仅模型主动写入，不做对话自动总结。
- 不做向量/语义检索；搜索只在标题、标签和正文中做字面匹配。
- 提示词中的索引每层默认最多显示 20 条（总字符数也有上限），超出时会提示截断，需要模型调用 `memory_read` 查看完整索引。
- “项目”按会话所在 DSH 工作区的根目录识别；无法解析到工作区时用会话当前工作目录（归一化后的路径）。改变项目路径后，旧路径下的项目记忆不会自动迁移。
- 写入队列只在同一 DSH 进程内串行化；多个进程同时写入同一 `$DSH_HOME` 时没有跨进程锁。
- 管理面板依赖 DSH Web GUI 的扩展点；当前版本在 Windows + DSH `0.3.0-rc.2` 上验证，其他平台/版本未验证。
- 本插件与 `dsh-deepseek-web-chat` 等嵌入网页聊天的插件没有记忆联动。

## 开发与测试

不需要安装依赖，使用 Node.js（本项目测试使用 v24.22.3）运行：

```bash
node --test tests/store.test.mjs tests/memory.test.mjs tests/plugin.test.mjs tests/routes.test.mjs tests/client.test.mjs
```

也可以运行 `npm test`（如果本机有 npm）。

测试覆盖存储与并发写、项目隔离与升级到全局、提示词索引注入、记忆工具、Host 管理路由、Client 槽位注册与静态资源检查。

目录结构：

```text
.
├─ index.js          # Host 入口：注册记忆工具、提示词索引与管理路由
├─ store.js          # 分层记忆 JSON 存储与校验
├─ memory.js         # 索引渲染与三个模型工具
├─ routes.js         # 管理面板使用的认证 API 处理
├─ client.js         # Web 管理面板
├─ cordis.patch.yml  # DSH bundle 挂载声明
├─ locale/
│  ├─ en.json
│  └─ zh.json
├─ icon.svg
├─ tests/
├─ package.json
├─ README.md
└─ LICENSE
```

## 常见问题

**记忆会跨会话保留吗？**
会。记忆保存在 `$DSH_HOME/memory/` 下，新会话只要插件处于启用状态就会看到全局记忆和当前项目的项目记忆索引。

**为什么模型没有自动记住一段对话？**
这是设计选择：只有你明确要求记住，或模型判断某条信息是稳定、长期、可复用的，它才调用写入工具。没有自动对话总结。

**全局记忆和项目记忆怎么区分？**
按内容归属：只和当前项目相关的写项目记忆，跨项目通用的写全局记忆。你也可以直接要求“存到全局”或“存到这个项目”。

**为什么面板里看不到某个项目？**
面板会列出 DSH 已登记的工作区，以及已经保存过项目记忆的路径。如果会话工作在一个未登记为工作区的目录中，在第一次保存该项目的记忆后才会出现在项目列表里。

**停用或卸载插件会删除记忆吗？**
不会。记忆文件保留在 `$DSH_HOME/memory/`，重新启用后可继续使用；需要清理时请用面板删除条目，或在停止 DSH 后手动处理对应 JSON 文件。

**为什么从 GitHub 地址安装很慢或失败？**
可能是网络访问 GitHub 受限，或 DSH 的 GitHub 连通性检查超时。请改用「方式二：下载 Release ZIP」，解压后从本地目录安装。

**记忆只对 DSH Agent 生效吗？**
是的。它不会进入其他嵌入网页聊天的插件或 DSH 之外的模型；如果想让某个会话使用这些记忆，请使用 DSH Agent 会话。

## English overview

A community plugin for **DeepSeek Harness** that adds layered long-term memory for agents: **global memory** shared across every session and project, plus **project memory** isolated to the current project. An index of both layers is injected into prompts; agents can save, read, and forget memories through `memory_remember`, `memory_read`, and `memory_forget`, and a **Memory** panel in the Web UI lets you browse and manage both layers. Memory is stored as local plaintext JSON, there is no vector search or automatic conversation summarization, and the plugin does not modify the DSH installation. Tested on Windows with DSH `0.3.0-rc.2`. Install from `https://github.com/Miss-Mr/dsh-layered-memory` or download the Release ZIP; see the sections above for details. Not affiliated with DeepSeek.

## 反馈与贡献

- Issues: <https://github.com/Miss-Mr/dsh-layered-memory/issues>
- 欢迎提交 Pull Request；请说明改动目的，并尽量保持只使用 DSH 公开的扩展点。

## License

[MIT](./LICENSE)
