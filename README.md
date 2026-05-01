# SkillManage

> 本地 Skill 可视化管理系统 — 扫描、浏览、编辑、版本管理、同步，一站式搞定。

技可进乎道，艺可通乎神。

---

## 功能概览

| 模块 | 说明 |
|------|------|
| **全盘扫描** | 自动扫描本地多目录下的 `SKILL.md`，识别 scope / source / 符号链接，结果带缓存 |
| **多维筛选** | 按层级、来源、分类、Agent、项目筛选 + 关键词搜索，卡片网格展示 |
| **详情编辑** | 抽屉式详情面板，内置 Markdown 编辑器，保存即自动创建版本快照 |
| **复制 / 移动** | Skill 在 global ↔ project 之间自由迁移，符号链接自动处理 |
| **版本管理** | 编辑自动快照 + 手动快照，Diff 对比，一键回滚，内容 hash 去重 |
| **回收站** | 删除即进回收站，7 天 TTL 自动清理，支持恢复（含符号链接重建） |
| **分类引擎** | 15+ 预定义类目，关键词自动匹配，支持中英文 |
| **GitHub 同步** | 配置 Token + 仓库地址，预览 → 上传 / 下载，支持 tar 导出 |
| **实时监听** | chokidar 文件监听 + WebSocket 广播，改文件前端自动刷新 |
| **批量操作** | 多选模式，全选 / 反选 / 批量删除 |
| **本地扫描配置** | UI 可视化管理扫描路径，不用改配置文件 |

---

## 技术栈

| 层级 | 选型 |
|------|------|
| 前端框架 | Vue 3 + TypeScript（Composition API + `<script setup>`） |
| UI 组件库 | Ant Design Vue 4.x |
| 构建工具 | Vite 6 |
| 后端框架 | Fastify 5 |
| 实时通信 | WebSocket（`@fastify/websocket`） |
| 文件监听 | chokidar（防抖 500ms + 缓存失效 + WS 广播） |
| Markdown 解析 | gray-matter（YAML frontmatter 解析） |
| CLI 入口 | `bin/cli.js`，npm 全局安装后 `skillManage` 启动 |
| Node 版本 | ≥ 20（ESM 模式） |

---

## 快速开始

### 环境要求

- Node.js ≥ 20
- npm ≥ 9

### 安装依赖

```bash
cd skillManage
npm install
```

### 开发模式

前后端同时启动（Vite dev server + Fastify hot reload）：

```bash
npm run dev
```

- 前端：`http://localhost:5173`（Vite，自动代理 API 到后端）
- 后端 API：`http://localhost:3456`

### 构建

```bash
npm run build
```

构建产物输出到 `dist/` 目录：
- `dist/web/` — 前端静态资源
- `dist/server/` — 后端编译产物

### 生产启动

```bash
npm start
```

或通过 CLI（全局安装后）：

```bash
npm install -g .
skillManage
```

启动后自动打开浏览器，访问 `http://localhost:3456`。

### 桌面应用（Electron）

全量构建（前端 + 后端 + Electron）：

```bash
npm run build:all
```

开发调试 Electron：

```bash
npm run dev:electron
```

打包安装程序：

```bash
# 当前平台
npm run dist

# 指定平台
npm run dist:win      # Windows (.exe)
npm run dist:mac      # macOS (.dmg)
npm run dist:linux    # Linux (.AppImage)
```

打包产物输出到 `release/` 目录，双击即用，无需安装 Node.js。

---

## 项目结构

```
skillManage/
├── bin/
│   ├── cli.js              # CLI 入口，npm 全局命令
│   └── prepare.js          # 首次运行准备脚本
├── electron/
│   ├── main.ts             # Electron 主进程入口
│   └── preload.ts          # 预加载脚本（contextBridge）
├── build/
│   └── icon.svg            # 应用图标
├── server/
│   ├── index.ts            # Fastify 服务入口，WS、静态文件、端口重试
│   ├── types.ts            # 服务端类型定义
│   ├── routes/
│   │   ├── skills.ts       # Skill CRUD + 扫描 + 调试
│   │   ├── manage.ts       # 复制 / 移动
│   │   ├── versions.ts     # 版本快照 / Diff / 回滚
│   │   ├── trash.ts        # 回收站
│   │   ├── sync.ts         # GitHub 同步
│   │   └── local-scan.ts   # 本地扫描路径管理
│   ├── scanner/
│   │   ├── discovery.ts    # 全盘扫描引擎
│   │   ├── parser.ts       # SKILL.md 解析
│   │   ├── symlink.ts      # 符号链接处理
│   │   ├── agents.ts       # Agent 识别
│   │   ├── taxonomy.ts     # 分类引擎
│   │   ├── nlp.ts          # 关键词匹配
│   │   └── watcher.ts      # 文件监听
│   ├── sync/
│   │   ├── config.ts       # 同步配置管理
│   │   ├── github.ts       # GitHub API 交互
│   │   ├── vault.ts        # Vault 状态管理
│   │   ├── upload.ts       # 上传逻辑
│   │   ├── download.ts     # 下载逻辑
│   │   ├── export.ts       # tar 导出
│   │   ├── layout.ts       # 仓库目录布局
│   │   └── secrets.ts      # Token 加密存储
│   ├── trash/
│   │   └── store.ts        # 回收站存储（7 天 TTL）
│   └── versioning/
│       └── store.ts        # 版本快照存储
├── web/
│   ├── index.html
│   └── src/
│       ├── main.ts              # Vue 应用入口
│       ├── App.vue              # 根组件，路由 + 全局状态
│       ├── composables/
│       │   ├── useSkills.ts     # Skill 数据管理
│       │   └── useWebSocket.ts  # WebSocket 实时通信
│       ├── components/
│       │   ├── layout/          # AppHeader / AppSidebar / AppFooter
│       │   ├── skill/           # SkillGrid / SkillCard / SkillDetail / SkillMoveModal
│       │   ├── version/         # VersionHistory / DiffViewer
│       │   ├── trash/           # TrashView
│       │   ├── sync/            # SyncView
│       │   ├── scan/            # LocalScanView
│       │   └── common/          # StatsBar / IconFont
│       ├── types/
│       │   └── index.ts         # 前端类型定义
│       ├── utils/
│       │   └── agents.ts        # Agent 工具函数
│       ├── styles/
│       │   ├── tokens.css       # 设计令牌（色板 / 字体 / 动画）
│       │   └── boot.css         # 启动样式
│       └── assets/
│           └── iconfont.svg     # 图标精灵图
├── package.json
├── tsconfig.json                # 前端 TS 配置
├── tsconfig.server.json         # 后端 TS 配置
├── tsconfig.electron.json       # Electron TS 配置
├── electron-builder.yml         # Electron 打包配置
└── vite.config.ts               # Vite 配置（代理 / 别名 / 构建）
```

---

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3456` | 服务端口，占用时自动尝试 +1 到 +4 |
| `SKILL_MANAGE_NO_OPEN` | — | 设为 `1` 不自动打开浏览器 |
| `SKILL_MANAGE_EXTRA_PATHS` | — | 额外扫描路径，多个路径用 `:` 分隔 |

---

## 默认扫描路径

支持 42+ 种 AI 编程助手的 Skill 目录，自动识别并归类。

### 全局 Skill（`~/` 下）

按 Agent 扫描各自的全局路径，主要包括：

| Agent | 全局路径 |
|-------|---------|
| Claude Code | `~/.claude/skills/` |
| Cursor | `~/.cursor/skills/` |
| Codex | `~/.codex/skills/` |
| Gemini CLI | `~/.gemini/skills/` |
| GitHub Copilot | `~/.copilot/skills/` |
| Windsurf | `~/.codeium/windsurf/skills/` |
| Trae | `~/.trae/skills/` |
| Roo Code | `~/.roo/skills/` |
| OpenClaw | `~/.openclaw/skills/` |
| Universal（共享） | `~/.agents/skills/`、`~/.config/agents/skills/` |
| …（共 42 个 Agent） | 详见 `server/scanner/agents.ts` |

### 插件 Skill

- 读取 `~/.claude/plugins/config.json` 中已启用的插件
- 递归扫描插件安装目录下的 `skills/` 子目录
- 排除 `marketplaces/` 候选目录（未启用的不扫）

### 项目级 Skill

1. `~/.claude/projects/` 下已注册的项目
2. 常用项目根目录自动发现：`~/Documents`、`~/Projects`、`~/Developer`、`~/Code`、`~/workspace`、`~/dev`、`~/work`、`~/repos`、`~/src`
3. 当前工作目录向上 3 级
4. 每个发现的项目会扫描所有 Agent 的项目路径（如 `.claude/skills/`、`.cursor/skills/`、`.agents/skills/` 等）

### 自定义路径

- UI 配置的自定义路径（存储在 `~/.skillManage/local-scan.json`）
- 环境变量 `SKILL_MANAGE_EXTRA_PATHS` 指定的额外路径（多个用 `:` 或 `,` 分隔）


