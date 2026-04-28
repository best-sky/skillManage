export interface AgentMeta {
  id: string
  name: string
  icon: string
  color: string
}

export const AGENTS: AgentMeta[] = [
  { id: 'claude-code', name: 'Claude Code', icon: 'agent-claude', color: '#805AD5' },
  { id: 'cursor', name: 'Cursor', icon: 'agent-cursor', color: '#3182CE' },
  { id: 'codex', name: 'Codex', icon: 'agent-other', color: '#2B6CB0' },
  { id: 'windsurf', name: 'Windsurf', icon: 'agent-windsurf', color: '#38A169' },
  { id: 'trae', name: 'Trae', icon: 'agent-other', color: '#DD6B20' },
  { id: 'trae-cn', name: 'Trae CN', icon: 'agent-other', color: '#C05621' },
  { id: 'codebuddy', name: 'CodeBuddy', icon: 'agent-other', color: '#319795' },
  { id: 'kiro-cli', name: 'Kiro CLI', icon: 'agent-other', color: '#2F855A' },
  { id: 'openclaw', name: 'OpenClaw', icon: 'agent-other', color: '#C53030' },
  { id: 'gemini-cli', name: 'Gemini CLI', icon: 'agent-other', color: '#6B46C1' },
  { id: 'github-copilot', name: 'GitHub Copilot', icon: 'agent-other', color: '#2D3748' },
  { id: 'continue', name: 'Continue', icon: 'agent-other', color: '#4A5568' },
  { id: 'antigravity', name: 'Antigravity', icon: 'agent-other', color: '#553C9A' },
  { id: 'augment', name: 'Augment', icon: 'agent-other', color: '#D69E2E' },
  { id: 'roo', name: 'Roo Code', icon: 'agent-other', color: '#9C4221' },
  { id: 'universal', name: 'Universal', icon: 'agent-other', color: '#718096' },
]

export const AGENT_META: Record<string, AgentMeta> = {}
for (const a of AGENTS) {
  AGENT_META[a.id] = a
}

export const AGENT_ORDER = AGENTS.map((a) => a.id)

export function getAgentMeta(id: string): AgentMeta {
  if (AGENT_META[id]) return AGENT_META[id]
  if (id.startsWith('custom:')) {
    const folderName = id.slice(7)
    return { id, name: `本地:${folderName}`, icon: 'agent-other', color: '#718096' }
  }
  return { id, name: id, icon: 'agent-other', color: '#8A8580' }
}

export const SOURCE_LABELS: Record<string, string> = {
  newmax: 'Newmax 框架',
  agents: 'Agents 平台',
  local: '本地',
  symlink: '符号链接',
  unknown: '未知',
}

export const SOURCE_COLORS: Record<string, string> = {
  newmax: 'purple',
  agents: 'blue',
  local: 'green',
  symlink: 'cyan',
  unknown: 'default',
}

export const SCOPE_LABELS: Record<string, string> = {
  global: '全局',
  project: '项目级',
  plugin: '插件',
}

export const SCOPE_COLORS: Record<string, string> = {
  global: 'blue',
  project: 'orange',
  plugin: 'green',
}

export const CATEGORY_META: Record<string, { name: string; icon: string; color: string }> = {
  'code-dev': { name: '代码开发', icon: 'cat-code', color: 'blue' },
  'content': { name: '内容创作', icon: 'cat-content', color: 'purple' },
  'image-gen': { name: '图片生成', icon: 'cat-design', color: 'magenta' },
  'design': { name: '设计/UI', icon: 'cat-design', color: 'magenta' },
  'data': { name: '数据分析', icon: 'cat-data', color: 'cyan' },
  'web-search': { name: '网络搜索', icon: 'cat-bolt', color: 'geekblue' },
  'social': { name: '社交媒体', icon: 'cat-chat', color: 'blue' },
  'doc': { name: '文档处理', icon: 'cat-book', color: 'green' },
  'comms': { name: '通讯协作', icon: 'cat-chat', color: 'lime' },
  'devops': { name: 'DevOps', icon: 'cat-devops', color: 'volcano' },
  'ai-ml': { name: 'AI/ML', icon: 'cat-ai', color: 'geekblue' },
  'business': { name: '商业', icon: 'cat-business', color: 'gold' },
  'communication': { name: '沟通协作', icon: 'cat-chat', color: 'lime' },
  'productivity': { name: '效率工具', icon: 'cat-bolt', color: 'orange' },
  'security': { name: '安全', icon: 'cat-lock', color: 'red' },
  'education': { name: '教育', icon: 'cat-book', color: 'green' },
  'translate': { name: '翻译/i18n', icon: 'cat-book', color: 'cyan' },
  'sysadmin': { name: '系统管理', icon: 'cat-devops', color: 'volcano' },
  'persona': { name: '人格/角色', icon: 'cat-chat', color: 'purple' },
  'other': { name: '其他', icon: 'cat-box', color: 'default' },
}

export function getCategoryMeta(id: string) {
  return CATEGORY_META[id] || { name: id, icon: 'cat-box', color: 'default' }
}
