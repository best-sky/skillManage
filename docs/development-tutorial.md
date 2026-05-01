# SkillManage 从零开发教程

> 本文档记录了 SkillManage（原 Skill Hub V2）从项目搭建到功能完善的完整开发历程，涵盖 8 个核心主题。适合想了解项目开发过程或学习 Vue 3 + Fastify 全栈开发的读者。

---

## 目录

- [第一章：项目初始化与 README 编写](#第一章项目初始化与-readme-编写)
- [第二章：复制/移动功能 Agent 化改造](#第二章复制移动功能-agent-化改造)
- [第三章：项目重命名实战](#第三章项目重命名实战)
- [第四章：GitHub 同步 Bug 诊断与修复](#第四章github-同步-bug-诊断与修复)
- [第五章：上传/下载功能完整实现](#第五章上传下载功能完整实现)
- [第六章：同步架构原理分析](#第六章同步架构原理分析)
- [第七章：UI 样式修复实战](#第七章ui-样式修复实战)
- [第八章：小红书幻灯片制作](#第八章小红书幻灯片制作)

---

## 第一章：项目初始化与 README 编写

### 1.1 背景

SkillManage 是一个本地 AI Skill 可视化管理系统，技术栈为 Vue 3 + Ant Design Vue 4.x + Fastify 5。项目的第一步是编写一份清晰的 README，让新接触的开发者能快速上手。

### 1.2 思路

编写 README 前需要做全面的项目探索：

1. **读 `package.json`** — 了解依赖、脚本命令、项目名称
2. **扫描目录结构** — 用 `Glob` 递归查看所有文件
3. **读关键入口文件** — `server/index.ts`（后端入口）、`web/src/App.vue`（前端入口）、`vite.config.ts`（构建配置）
4. **读 scanner 模块** — `server/scanner/agents.ts` 了解支持的 42+ 个 AI Agent
5. **读 tokens.css** — 了解设计系统（色板、字体、动画变量）

### 1.3 README 结构设计

最终确定的 README 包含以下章节：

| 章节 | 内容 |
|------|------|
| 项目简介 | 一句话定位 + slogan「技可进乎道，艺可通乎神」 |
| 功能概览 | 11 个核心模块的表格说明 |
| 技术栈 | 前后端技术选型一览 |
| 快速开始 | `npm install` → `npm run dev` → `npm start` |
| 项目结构 | 完整目录树 + 每个文件/目录的用途 |
| 环境变量 | PORT、SKILL_MANAGE_NO_OPEN、SKILL_MANAGE_EXTRA_PATHS |
| 默认扫描路径 | 全局（42 个 Agent 路径表）、插件、项目级、自定义 |

### 1.4 关键经验

- **先做全面探索再动手写**：通过 Glob、Grep、Read 系统性地了解项目，避免遗漏
- **用表格呈现结构化信息**：功能模块、技术栈、环境变量都用表格展示，清晰易读
- **扫描路径按层级组织**：全局 → 插件 → 项目级 → 自定义，从通用到特殊
- **迭代式完善**：先写完整版，再根据反馈删减（删掉了「数据存储」「V1 差异」「许可证」「API 概览」等不需要的章节）

---

## 第二章：复制/移动功能 Agent 化改造

### 2.1 问题背景

原来的 `SkillMoveModal.vue` 组件中，复制/移动目标只有两个选项：

- **「全局」** — 写死指向 `~/.claude/skills/`
- **「项目级」** — 指向 `<project>/.claude/skills/`

但系统支持 42+ 种 AI Agent（Claude Code、Cursor、Codex、Windsurf 等），每个 Agent 有独立的 Skill 目录。「全局」这个选项有歧义——用户不知道是复制到哪个 Agent 的目录。

### 2.2 改造方案

**核心思路**：把「全局」这个笼统选项替换为已安装的 Agent 列表，让用户明确选择目标 Agent。

#### 后端改造（`server/routes/manage.ts`）

1. **引入 AGENTS 注册表**：

```typescript
import { AGENTS } from '../scanner/agents.js'
```

2. **新增路径解析函数**：

```typescript
function resolveAgentSkillsDir(
  agentId: string,
  scope: 'global' | 'project',
  projectPath?: string
): string | null {
  const agent = AGENTS.find((a) => a.id === agentId)
  if (!agent) return null
  if (scope === 'global') {
    return path.join(homedir, agent.globalPaths[0])
  } else {
    if (!projectPath) return null
    return path.join(projectPath, agent.projectPaths[0])
  }
}
```

3. **修改 copy/move 端点**：接受 `agent` 参数，用 `resolveAgentSkillsDir()` 替代硬编码路径

4. **扩展 `/api/agents` 接口**：返回 `globalPaths` 和 `projectPaths`，让前端知道每个 Agent 的目录

#### 前端改造（`SkillMoveModal.vue`）

1. **动态加载 Agent 列表**：组件打开时调用 `/api/agents` 获取完整 Agent 信息（含路径）
2. **按 Agent 分组展示**：
   - 全局目录区：只显示有 Skill 的 Agent（通过 `stats.byAgent` 过滤）
   - 项目级区：每个项目 × 每个支持项目路径的 Agent
3. **传递 agent 参数**：emit 签名从 `(action, targetScope, projectPath?)` 改为 `(action, agent, targetScope, projectPath?)`

#### App.vue 适配

`handleCopy` 和 `handleMove` 函数签名新增 `agent` 参数，POST 请求 body 中加入 `agent` 字段。

### 2.3 关键经验

- **前后端联动改造**：先改后端 API（加参数），再改前端组件（加 UI），最后改调用层（传参），自底向上
- **不硬编码路径映射**：前端不维护 Agent → 路径的映射表，而是从后端 API 获取，保持单一数据源
- **只展示有意义的选项**：通过 `stats.byAgent` 过滤掉没有任何 Skill 的 Agent，避免选项过多

---

## 第三章：项目重命名实战

### 3.1 背景

将项目名从 `skill-hub-v2` 统一改为 `skillManage`。

### 3.2 变更范围排查

使用 Grep 搜索所有涉及旧名称的位置：

```
Grep: pattern="skill-hub-v2|Skill Hub V2|SKILL_HUB_"
      glob="!{node_modules,dist,.git}/**"
```

### 3.3 重命名规则

| 场景 | 旧值 | 新值 |
|------|------|------|
| npm 包名/CLI 命令 | `skill-hub-v2` | `skillManage` |
| 显示名称 | `Skill Hub V2` | `SkillManage` |
| 环境变量前缀 | `SKILL_HUB_` | `SKILL_MANAGE_` |
| 配置目录 | `~/.skill-hub-v2/` | `~/.skillManage/` |

### 3.4 修改文件清单（共 22 个）

| 文件 | 变更内容 |
|------|----------|
| `package.json` | name + bin 命令名 |
| `package-lock.json` | name + bin |
| `README.md` | 标题、CLI 命令、目录结构、配置路径 |
| `server/routes/local-scan.ts` | 配置目录 `.skill-hub-v2` → `.skillManage` |
| `server/scanner/discovery.ts` | 配置路径 + 环境变量名 |
| `server/index.ts` | `SKILL_HUB_NO_OPEN` → `SKILL_MANAGE_NO_OPEN` |
| `server/routes/skills.ts` | `SKILL_HUB_EXTRA_PATHS` → `SKILL_MANAGE_EXTRA_PATHS` |
| `web/index.html` | 页面标题 |
| `web/src/App.vue` | 关于弹窗标题 |
| `web/src/components/layout/AppFooter.vue` | 页脚文字 |
| `bin/prepare.js` | 环境变量名 |
| `_temp/` 下 12 个演示 HTML | 所有显示名替换 |

### 3.5 验证步骤

1. 修改完成后再次 Grep 搜索旧名称，确认源码中无残留
2. `dist/` 目录是构建产物，重新 `npm run build` 即可同步
3. 注意：项目文件夹名（`skill-hub-v2`）未改动，这是文件系统层面的操作

### 3.6 关键经验

- **先搜后改**：用 Grep 全面排查，建立完整清单，不要凭记忆改
- **批量替换用 `replace_all: true`**：演示 HTML 中多处出现的名称可一次性替换
- **分层执行**：源码文件 → 文档 → 演示文件 → 构建产物，由核心到外围
- **不遗漏注释**：代码注释中的旧名称也要更新（如 `// Extra paths from SKILL_HUB_EXTRA_PATHS`）

---

## 第四章：GitHub 同步 Bug 诊断与修复

### 4.1 问题一：GitHub 连接不上

#### 现象

用户在同步页面点击「验证连接」，浏览器报错 `strict-origin-when-cross-origin`。

#### 诊断过程

1. **检查 Vite proxy 配置** — `vite.config.ts` 中已配置 `/api` → `http://127.0.0.1:3456`，理论上不该跨域
2. **检查端口监听状态** — 用 `netstat -ano` 排查：

```
后端 (3456) → 监听在 127.0.0.1（IPv4）
Vite (5173) → 监听在 [::1]（IPv6）
```

3. **根因确认** — Vite 监听 IPv6，后端监听 IPv4，proxy 转发跨协议失败

#### 修复

在 `vite.config.ts` 中显式指定 Vite 监听 IPv4：

```typescript
server: {
  port: 5173,
  host: '127.0.0.1',  // 新增：强制 IPv4
  proxy: { ... }
}
```

### 4.2 问题二：保存配置后 Access Token 清空

#### 现象

保存成功后，切换 tab 再切回来，Access Token 输入框变为空。

#### 诊断过程

1. 后端 `GET /api/sync/config` 的 `toPublic()` 方法出于安全考虑**不返回 token**，只返回 `hasToken: boolean`
2. 前端 `loadConfig` 每次 `onMounted` 时执行，拿不到 token 值，所以 token 始终为空

#### 修复方案

引入 `tokenMasked` 状态管理：

```typescript
const tokenMasked = ref(false)

const loadConfig = async () => {
  const data = await res.json()
  if (data.repoUrl) config.value.repoUrl = data.repoUrl
  if (data.hasToken && !config.value.token) {
    config.value.token = '••••••••'
    tokenMasked.value = true
  }
}
```

- 聚焦输入框时清空掩码，允许输入新 token
- 验证连接时，掩码状态调后端 `/api/sync/revalidate`（用服务端存储的 token）
- 保存配置时，掩码状态不发送 token，后端复用已存储的 token

#### 后端配合修改

```typescript
// server/routes/sync.ts — saveConfig
const existing = await readConfig()
const token = rawToken || existing?.token  // 前端没传 token 时复用已存储的
```

### 4.3 问题三：saveConfig HTTP 方法不匹配

#### 现象

点击「保存配置」返回 404。

#### 根因

前端用 `PUT /api/sync/config`，后端只注册了 `POST /api/sync/config`。

#### 修复

前端 `method: 'PUT'` 改为 `method: 'POST'`。

### 4.4 关键经验

- **IPv4/IPv6 是 Windows 开发的常见坑**：Vite 默认可能监听 IPv6，后端默认 IPv4，需要显式统一
- **安全与用户体验的平衡**：token 不能通过 GET 返回（安全），但前端需要知道 token 是否已配置（体验），通过 `hasToken` 布尔值 + 掩码方案解决
- **先诊断后修复**：用 `netstat` 看端口、用 `Invoke-WebRequest` 测 API、逐步缩小范围

---

## 第五章：上传/下载功能完整实现

### 5.1 背景

`SyncView.vue` 中的上传和下载按钮原来只是占位符：

```typescript
const handleUpload = () => { message.info('上传功能开发中...') }
const handleDownload = () => { message.info('下载功能开发中...') }
```

后端 API 已经完整实现，需要补全前端交互。

### 5.2 上传功能实现

#### UI 组件结构

```
上传 Skills（卡片点击触发）
  └─ 上传预览面板
       ├─ 加载状态（Spin + 文字）
       ├─ 预览摘要（本地 skill 总数 / 可同步数 / 排除数）
       ├─ 统计网格（新增 / 更新 / 删除 / 未变 — 四色卡片）
       ├─ 密钥扫描结果（danger / warn 分级展示）
       ├─ 变动列表（按 skill 列出状态 + 文件变动数）
       └─ 确认按钮（检查密钥扫描 + 变动数）
```

#### 核心逻辑

```typescript
const openUploadPreview = async () => {
  // 调用 POST /api/sync/upload/preview
  // 返回 preview 对象包含：localSkillCount, skillChanges, totals, scan
}

const confirmUpload = async () => {
  // 调用 POST /api/sync/upload
  // 传入 allowSecrets: boolean（用户已勾选确认密钥误报）
}
```

#### 密钥扫描交互

当检测到 danger 级别密钥时，上传按钮默认禁用，用户需要勾选「我已确认，这些是误报，继续上传」才能解锁。

### 5.3 下载功能实现

#### UI 组件结构

```
下载 Skills（卡片点击触发）
  └─ 下载面板
       ├─ 统计网格（仅仓库 / 两边不同 / 仅本地 / 两边一致）
       ├─ 筛选标签（全部 / 仅新增 / 有差异 / 仅本地）
       ├─ 全选 + 已选计数
       ├─ Skill 列表（checkbox + 状态标签 + 名称 + 差异数）
       └─ 确认按钮 → 弹出确认对话框（含覆盖警告）
```

#### 核心逻辑

```typescript
const openDownloadListing = async () => {
  // 调用 GET /api/sync/download/listing
  // 返回 listing: { rows, totals }
}

const applyDownload = async () => {
  // 调用 POST /api/sync/download
  // 传入 keys: string[]（用户选中的 skill key）
}
```

#### 筛选与选择

- **筛选**：`all | remote_only | different | local_only` 四种 filter
- **全选**：只选中可下载的项（`remote_only` 和 `different` 状态，排除 `excluded` 的）
- **覆盖警告**：下载面板的确认弹窗会列出会被覆盖的本地 skill

### 5.4 关键经验

- **参考旧版实现**：项目有 V1 的 React 版本（`tools/skill-hub/web/src/components/SyncView.tsx`），完整的上传/下载逻辑可以直接参考移植
- **TypeScript 类型先行**：先定义 `UploadPreview`、`DownloadListing`、`SyncSkillRow` 等接口，再写组件逻辑
- **按钮状态管理**：`loading`、`disabled`、`confirming` 多个状态协同，确保不能重复提交

---

## 第六章：同步架构原理分析

### 6.1 核心设计：Vault 中间层

本地 Skills 和 GitHub 仓库之间隔了一个 **Vault** 目录：

```
本地 Skills  ←→  Vault（本地 git clone）  ←→  GitHub 远程仓库
```

Vault 路径：`~/.local/share/skill-hub/vault/<owner>__<repo>/`

这样设计的好处：
- push 失败不损坏本地正在使用的 Skills
- 文件监听器不会看到半写入状态
- 上传和下载是独立的单向流

### 6.2 上传流水线（6 步）

| 步骤 | 模块 | 作用 |
|------|------|------|
| 1. ensureVault | `vault.ts` | 确保 vault clone 存在且最新（clone / fetch+reset） |
| 2. materialize | `layout.ts` | 遍历本地 Skills，读文件内容，计算 SHA1，过滤不可同步的 |
| 3. diff | `upload.ts` | 与 vault 文件逐一比对 SHA1，输出 add/update/delete/unchanged |
| 4. secrets scan | `secrets.ts` | 正则匹配 10+ 种密钥模式（OpenAI key、AWS key、JWT 等） |
| 5. preview | 路由层 | 返回摘要给前端，不做写入 |
| 6. confirm | `upload.ts` | 重新跑 materialize+diff+scan → 写文件 → git add → commit → push |

**安全设计**：confirm 时重新执行整个流水线，不信任客户端 preview 结果。

### 6.3 下载流程（5 步）

| 步骤 | 作用 |
|------|------|
| 1. ensureVault | 同上 |
| 2. readRemoteSkills | 遍历 vault，按 `<agent>/<name>/` 分组 |
| 3. 本地物化 | 同样方式读取本地 Skills |
| 4. computeDownloadListing | 双向比对：remote_only / local_only / identical / different |
| 5. applyDownload | 根据 agent 映射本地路径，清空目标 → 逐文件拷贝 |

### 6.4 Git 认证安全

- Token **不写入** remote URL（避免 `git remote -v` 泄露）
- 每次 git 网络操作通过临时 `credential.helper` + 环境变量 `SKILLHUB_GIT_TOKEN` 注入
- Token 文件存储权限 `0600`（仅当前用户可读）

### 6.5 密钥扫描规则

| 级别 | 类型 | 示例 |
|------|------|------|
| danger | OpenAI API Key | `sk-[a-zA-Z0-9_-]{20,}` |
| danger | GitHub PAT | `ghp_[a-zA-Z0-9]{30+}` |
| danger | AWS Access Key | `AKIA[0-9A-Z]{16}` |
| danger | Private Key | `-----BEGIN ... PRIVATE KEY-----` |
| warn | 绝对路径 | `/Users/xxx/...`、`C:\Users\xxx\...` |

### 6.6 关键经验

- **中间层设计是核心**：Vault 隔离了「正在使用的文件」和「正在同步的文件」，避免半写入和回滚问题
- **双重扫描保安全**：preview 扫一次让用户看，confirm 再扫一次防篡改
- **SHA1 去重**：文件对比用 hash 而不是内容比较，性能好且准确

---

## 第七章：UI 样式修复实战

### 7.1 Header 位置偏移问题

#### 现象

点击 Skills tab 时，`header-center`（tab 切换器）的位置会发生偏移，与其他 tab 不对齐。

#### 根因分析

```
.top-header 使用 justify-content: space-between 布局
  ├─ header-left（品牌 logo）
  ├─ header-center（tab 切换器）
  └─ header-right（操作按钮 + 搜索框）
```

问题在于：切换到 Skills tab 时，`header-right` 多了一个搜索框，宽度变大，`space-between` 布局下中间元素被挤偏了。

#### 修复方案

将 `display: flex` + `justify-content: space-between` 改为 **CSS Grid 三栏布局**：

```css
.top-header {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
}
```

配合右侧区域靠右对齐：

```css
.header-right {
  justify-content: flex-end;
}
```

**原理**：三栏 Grid 布局中，中间列固定为 `auto`（内容宽度），两侧各占 `1fr`。无论右侧内容怎么变化，中间列始终居中。

### 7.2 关键经验

- **Grid > Flex 在三栏居中场景**：当需要中间元素严格居中、两侧内容宽度不等时，Grid 三栏是最佳方案
- **从布局原理分析问题**：不是「加个 margin」的表面修复，而是理解 `space-between` 的分配机制后选择正确的布局方案

---

## 第八章：小红书幻灯片制作

### 8.1 背景

为 SkillManage 产品制作小红书推广幻灯片，7 页竖版（1080×1440，3:4 比例）。

### 8.2 准备工作

#### 获取产品截图

1. 启动开发服务器（`npm run dev`）
2. 用 Playwright 截取产品 UI：

```bash
npx playwright screenshot \
  --viewport-size="1440,900" \
  --wait-for-timeout=8000 \
  http://localhost:3457 \
  "_temp/screenshots/01-main.png"
```

注意等待时间要足够长（8 秒），确保后端扫描完成、数据加载完毕。

#### 提取设计系统

从项目的 `tokens.css` 中提取品牌资产：

```css
:root {
  --bg: #F5F0EB;          /* 暖米底色 */
  --accent: #9B2C2C;       /* 赤土红 */
  --ink: #2D2A26;           /* 墨色文字 */
  --font-serif: "Noto Serif SC", Georgia, serif;
  --font-sans: "Noto Sans SC", system-ui, sans-serif;
}
```

### 8.3 幻灯片结构

采用**多文件架构**——每页独立 HTML + 共享 CSS token：

```
_temp/xhs-slides/
├── shared/
│   └── tokens.css        # 设计令牌（色板/字体/纹理）
├── slides/
│   ├── 01-cover.html     # 封面
│   ├── 02-pain.html      # 痛点
│   ├── 03-solution.html  # 解决方案（含 UI 截图）
│   ├── 04-features.html  # 核心功能
│   ├── 05-agents.html    # 支持的 Agent
│   ├── 06-tech.html      # 技术栈
│   └── 07-cta.html       # 结尾 CTA
└── output/               # 截图输出
```

### 8.4 各页设计要点

| 页码 | 主题 | 设计手法 |
|------|------|----------|
| 01 封面 | 品牌展示 | 圆形「技」字印章 + 四角装饰线 + radial-gradient 微光 |
| 02 痛点 | 问题共鸣 | 四张卡片列表，编号淡化处理，底部引导语 |
| 03 方案 | 产品展示 | 真实 UI 截图 + 三列数据统计（42+ Agent / 187 Skill / 3s 扫描） |
| 04 功能 | 核心能力 | 2×3 卡片网格，每张配汉字图标 + 标签 |
| 05 Agent | 兼容性 | 标签云（三级强调：primary/secondary/default）+ 大字「42+」 |
| 06 技术栈 | 技术信任 | 分层条形布局 + 底部暗色代码块（Quick Start） |
| 07 CTA | 行动号召 | 暗底反转 + 圆形印章 + 文言文 slogan + 命令行 |

### 8.5 截图与验证

批量截图所有页面：

```bash
$slides = @("01-cover","02-pain","03-solution",...)
foreach ($s in $slides) {
  npx playwright screenshot `
    --viewport-size="1080,1440" `
    --wait-for-timeout=2000 `
    "file:///path/$s.html" `
    "output/$s.png"
}
```

### 8.6 踩坑记录

1. **截图内嵌问题**：产品 UI 截图 base64 有 900KB+，太大无法内嵌 HTML。解决方案：使用相对路径引用图片文件，把截图放在 slides 同级目录
2. **`file://` 协议限制**：`file://` 下相对路径有时无法正常加载图片，改用绝对路径或把图片复制到同一目录
3. **等待时间不够**：首次截图截到了加载中状态，需要等待后端扫描完成（8 秒 `wait-for-timeout`）

### 8.7 关键经验

- **竖版尺寸**：小红书推荐 1080×1440（3:4），不是常规 16:9
- **多文件架构避免 CSS 串扰**：每页独立 HTML，共享 token.css，不会互相影响
- **用 Playwright 做截图验证**：比手动打开浏览器更高效，还能批量处理
- **品牌一致性**：所有页面从同一份 tokens.css 读取色板和字体，保证视觉统一

---

## 附录：开发环境与工具

### 技术栈

| 层级 | 选型 |
|------|------|
| 前端 | Vue 3 + TypeScript + Composition API |
| UI 库 | Ant Design Vue 4.x |
| 构建 | Vite 6 |
| 后端 | Fastify 5 + WebSocket |
| 文件监听 | chokidar |
| 截图/测试 | Playwright |
| Node 版本 | ≥ 20（ESM 模式） |

### 常用命令

```bash
npm install         # 安装依赖
npm run dev         # 开发模式（前后端同时启动）
npm run build       # 构建生产版本
npm start           # 生产模式启动
```

### 项目文件结构

```
skillManage/
├── bin/            # CLI 入口
├── server/         # Fastify 后端
│   ├── routes/     # API 路由（skills/manage/versions/trash/sync/local-scan）
│   ├── scanner/    # 扫描引擎（discovery/parser/agents/taxonomy/watcher）
│   ├── sync/       # GitHub 同步（config/github/vault/upload/download/secrets）
│   ├── trash/      # 回收站存储
│   └── versioning/ # 版本快照存储
├── web/            # Vue 3 前端
│   └── src/
│       ├── components/  # UI 组件（layout/skill/version/trash/sync/scan/common）
│       ├── composables/ # 状态管理 Hook（useSkills/useWebSocket）
│       ├── styles/      # 设计令牌（tokens.css）
│       └── types/       # TypeScript 类型定义
├── docs/           # 文档（本文件所在目录）
└── _temp/          # 临时文件（截图/幻灯片等）
```

---

> 文档生成时间：2026 年 4 月 29 日
