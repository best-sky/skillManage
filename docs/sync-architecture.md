# Skill Hub — GitHub 同步功能架构分析

## 整体架构

### 核心设计理念：「Vault 中间层」模式

本地 Skills 目录（`~/.claude/skills/` 等）和 GitHub 仓库之间，隔了一个 **Vault** 目录（`~/.local/share/skill-hub/vault/<owner>__<repo>/`）。上传和下载都不是直接操作，而是：

```
本地 Skills  ←→  Vault（本地 git clone）  ←→  GitHub 远程仓库
```

这样设计的好处：
- 文件监听器不会看到半写入状态的文件
- push 失败不会损坏本地正在使用的 Skills
- 上传和下载是两个独立的单向流，不是双向同步

### 文件组织结构

```
vault/
├── .git/                        # git 仓库元数据
├── .gitignore                   # 默认忽略规则
├── .skillhub/
│   └── manifest.json            # 元数据（schema 版本、上传时间、主机名）
├── claude-code/
│   ├── skill-a/
│   │   ├── SKILL.md
│   │   └── ...其他文件
│   └── skill-b/
│       └── SKILL.md
├── codex/
│   └── skill-c/
│       └── SKILL.md
└── universal/
    └── shared-skill/
        └── SKILL.md
```

每个 skill 按 `<agent>/<skill-name>/` 组织，其中 agent 对应不同的 AI 编程工具（claude-code、codex、antigravity 等）。

---

## 上传流程（6 步流水线）

### 第 1 步：ensureVault — 确保 vault clone 存在且最新

**文件：** `server/sync/vault.ts` → `ensureVault()`

```
vault 不存在？  ──→  git clone
vault 已存在 + remote 匹配？  ──→  git fetch + reset --hard origin/<branch>
vault 已存在 + remote 不同？  ──→  报错（用户需先断开旧仓库）
空仓库 clone 失败？  ──→  git init + remote add（兜底处理）
```

Git 认证方式：**从不**把 PAT 写入 remote URL（那样会被 `git remote -v` 泄露）。而是每次网络操作通过 `git -c credential.helper=...` 注入一次性凭证帮助器，Token 从环境变量 `SKILLHUB_GIT_TOKEN` 读取。

### 第 2 步：materialize — 将本地 Skills「物化」到内存

**文件：** `server/sync/layout.ts` → `materializeSkill()`

- 遍历每个 Skill 的目录，读取所有文件内容
- **过滤规则**（`isSyncableSkill()`）：
  - 排除 marketplace / plugin 安装的 skill
  - 排除框架（newmax / agents）安装的 skill
  - 排除 agent 未知的 skill
- **忽略列表**：`node_modules`、`__pycache__`、`.venv`、`.git`、`.idea`、`.vscode` 等
- **大文件跳过**：超过 1MB 的文件不上传
- 对每个文件计算 **SHA1 哈希**
- **文本 vs 二进制判断**：采样前 8KB 字节，非打印字符占比 < 2% 判定为文本

### 第 3 步：diff — 与 vault 现有文件比对

**文件：** `server/sync/upload.ts` → `planUpload()`

```
本地文件 SHA1  vs  vault 文件 SHA1
├── vault 中不存在  →  filesAdded++
├── SHA1 不同      →  filesUpdated++
└── SHA1 相同      →  filesUnchanged++

vault 中有但本地没有的  →  filesDeleted++ / toDelete[]
```

按 skill 维度汇总后，判定每个 skill 的状态：
- **add**：vault 中不存在 SKILL.md 且有新文件
- **update**：有文件变动
- **delete**：vault 中有但本地整个 skill 已不存在
- **unchanged**：完全一致

### 第 4 步：secrets scan — 密钥扫描

**文件：** `server/sync/secrets.ts`

对所有即将上传的**文本文件**逐行扫描，匹配 10+ 种密钥模式：

| 级别 | 类型 | 正则示例 |
|------|------|---------|
| danger | OpenAI API Key | `sk-[a-zA-Z0-9_-]{20,}` |
| danger | GitHub PAT Classic | `ghp_[a-zA-Z0-9]{30+}` |
| danger | GitHub PAT Fine-grained | `github_pat_[a-zA-Z0-9_]{30+}` |
| danger | AWS Access Key | `AKIA[0-9A-Z]{16}` |
| danger | Anthropic Key | `sk-ant-[a-zA-Z0-9_-]{20+}` |
| danger | Slack Token | `xox[baprs]-...` |
| danger | Google API Key | `AIza[0-9A-Za-z_-]{35}` |
| danger | Private Key Header | `-----BEGIN ... PRIVATE KEY-----` |
| danger | JWT | `eyJ...eyJ...` |
| warn | macOS 绝对路径 | `/Users/xxx/...` |
| warn | Linux 绝对路径 | `/home/xxx/...` |
| warn | Windows 绝对路径 | `C:\Users\xxx\...` |
| warn | Bearer Header | `Bearer [token]` |

如果检测到 danger 级别密钥且用户未勾选确认，**上传会被自动阻止**。

### 第 5 步：preview — 返回预览摘要给前端

**API：** `POST /api/sync/upload/preview`

此步骤**不做任何写入操作**，只返回：
- 本地 skill 总数 / 可同步数 / 被排除数
- 每个 skill 的变动明细（新增/更新/删除/未变 + 文件级细节）
- 密钥扫描结果
- 被跳过的文件列表（及原因）

### 第 6 步：confirm + execute — 用户确认后执行

**API：** `POST /api/sync/upload`

关键安全设计：**confirm 时重新执行整个 materialize + diff + scan 流程**，不信任客户端 preview 的结果。

执行顺序：
1. 把物化后的文件写入 vault 工作目录
2. 删除 toDelete 列表中的文件
3. 清理空目录（不递归进 .git）
4. 确保 .gitignore 存在
5. 写入 `.skillhub/manifest.json`
6. `git add -A` → `git commit` → `git push origin HEAD:<branch>`
7. 返回 commit SHA

---

## 下载流程

### 第 1 步：ensureVault — 同上，fetch 最新

### 第 2 步：readRemoteSkills — 读取 vault 中的 Skills

**文件：** `server/sync/download.ts` → `readRemoteSkills()`

- 遍历 vault 文件，按 `<agent>/<name>/` 分组
- 只认含有 `SKILL.md` 的目录为一个 skill
- 对每个文件计算 SHA1

### 第 3 步：本地 Skills 也用同样方式物化 + SHA1 哈希

### 第 4 步：computeDownloadListing — 双向比对

**API：** `GET /api/sync/download/listing`

取 remote 和 local 的 key 并集，每个 skill 判定四种状态：

| 状态 | 含义 | 用户操作 |
|------|------|---------|
| `remote_only` | 仓库有，本地没有 | 可选择下载（新增到本地） |
| `local_only` | 本地有，仓库没有 | 仅展示，不可下载 |
| `identical` | 两边文件 hash 完全一致 | 无需操作 |
| `different` | 两边都有但内容不同 | 可选择下载（会覆盖本地） |

排序优先级：different > remote_only > local_only > identical

### 第 5 步：applyDownload — 用户选择后执行

**API：** `POST /api/sync/download`

```
用户选择的 keys（如 ["claude-code/my-skill", "codex/tool"]）
   ↓
根据 agent 名字映射到本地目标路径：
  claude-code  →  ~/.claude/skills/<name>
  codex        →  ~/.codex/skills/<name>
  universal    →  ~/.agents/skills/<name>
  ...
   ↓
先清空本地目标 skill 目录的所有内容
   ↓
从 vault 逐文件拷贝到本地目标路径
   ↓
让 scanner 缓存失效，下次请求重新扫描
```

---

## 安全设计总结

| 维度 | 实现方式 |
|------|---------|
| **Token 存储** | `~/.config/skill-hub/credentials.json`，权限 `0600`（仅当前用户可读） |
| **Token 传输** | API 只在 POST 保存时发送，GET 永远不返回 token（返回 `hasToken: boolean`） |
| **Git 认证** | 通过临时环境变量 `SKILLHUB_GIT_TOKEN` + 一次性 `credential.helper` 注入，不出现在 remote URL 或进程参数中 |
| **路径防御** | 所有 vault 文件操作做 `path.normalize()` + 前缀检查，拒绝路径穿越 |
| **密钥扫描** | 上传前自动扫描，confirm 时重新扫描（不信任客户端） |
| **下载安全** | key 参数做 sanitize：不允许 `..`、`\`、深度不等于 2 的路径 |
| **进程隔离** | 所有 git 命令通过 `child_process.spawn` 执行，设 `GIT_TERMINAL_PROMPT=0` 和 `GIT_ASKPASS=echo` 防止交互式弹窗 |
| **超时保护** | git 命令有超时（clone 180s、fetch 120s、push 180s），超时后 SIGKILL |

---

## 数据流总图

```
┌──────────────────────────────────────────────────────────────┐
│                        前端 (SyncView.vue)                   │
│                                                              │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌───────────┐   │
│  │ 验证连接  │  │ 保存配置   │  │ 上传预览  │  │ 下载列表   │   │
│  └────┬─────┘  └─────┬─────┘  └────┬─────┘  └─────┬─────┘   │
│       │              │              │              │          │
└───────┼──────────────┼──────────────┼──────────────┼──────────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
  POST /validate  POST /config  POST /upload   GET /download
                                  /preview      /listing
        │              │              │              │
┌───────┼──────────────┼──────────────┼──────────────┼──────────┐
│       ▼              ▼              ▼              ▼          │
│  ┌─────────┐   ┌─────────┐   ┌──────────┐  ┌──────────┐     │
│  │github.ts│   │config.ts│   │ upload.ts │  │download.ts│    │
│  │         │   │         │   │          │  │          │     │
│  │ GitHub  │   │ 读写     │   │ 物化+diff │  │ 双向比对  │     │
│  │ REST API│   │ 凭证文件  │   │ +扫描     │  │          │     │
│  └────┬────┘   └────┬────┘   └────┬─────┘  └────┬─────┘     │
│       │              │              │              │          │
│       │              │              ▼              ▼          │
│       │              │        ┌──────────┐  ┌──────────┐     │
│       │              │        │ vault.ts  │  │ layout.ts│     │
│       │              │        │          │  │          │     │
│       │              │        │ git 操作  │  │ 文件物化  │     │
│       │              │        │ (clone/   │  │ 过滤/忽略 │     │
│       │              │        │  fetch/   │  │ SHA1 计算 │     │
│       │              │        │  push)    │  └──────────┘     │
│       │              │        └────┬─────┘                    │
│       │              │              │                          │
│       │              │              ▼                          │
│       │              │   ~/.local/share/skill-hub/vault/      │
│       │              │        ┌──────────┐                    │
│       │              │        │ Vault 目录 │ ←── git clone    │
│       │              │        └────┬─────┘                    │
│       │              │              │                          │
│       ▼              ▼              ▼                          │
│  api.github.com  ~/.config/    GitHub 仓库                    │
│                  skill-hub/                                    │
│                  credentials.json                              │
│                                                                │
│                     后端 (Fastify 服务器)                       │
└────────────────────────────────────────────────────────────────┘
```
