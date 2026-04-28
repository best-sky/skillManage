export interface SkillFrontmatter {
  name?: string
  description?: string
  'allowed-tools'?: string
  model?: string
  effort?: string
  'user-invocable'?: boolean
  'disable-model-invocation'?: boolean
  context?: string
  agent?: string
  paths?: string[]
  shell?: string
  'argument-hint'?: string
}

export interface Skill {
  id: string
  name: string
  description: string
  scope: 'global' | 'project' | 'plugin'
  agent: string
  source: 'local' | 'newmax' | 'agents' | 'symlink' | 'unknown'
  category: string
  path: string
  realPath: string
  symlinkTarget?: string
  projectName?: string
  projectPath?: string
  frontmatter: SkillFrontmatter
  content: string
  files: string[]
  enabled: boolean
  hasConflict: boolean
  lastModified: string
}

export interface Stats {
  total: number
  global: number
  project: number
  bySource: Record<string, number>
  byAgent: Record<string, number>
  byCategory: Record<string, number>
}

export interface Project {
  name: string
  path: string
  skillCount: number
}

export interface ConflictGroup {
  name: string
  skills: Skill[]
}

export interface CategorySummary {
  id: string
  name: string
  icon: string
  count: number
}

export interface VersionMeta {
  id: string
  skillPath: string
  skillName: string
  timestamp: string
  message: string
  source: 'auto' | 'manual'
  contentHash: string
}

export interface DiffLine {
  type: 'add' | 'remove' | 'same'
  lineNumber: { old?: number; new?: number }
  content: string
}

export interface DiffResult {
  oldVersion: VersionMeta
  newVersion: VersionMeta
  lines: DiffLine[]
}

export interface TrashEntry {
  id: string
  skillName: string
  originalPath: string
  scope: 'global' | 'project' | 'unknown'
  projectPath?: string
  isSymlink: boolean
  symlinkTarget?: string
  deletedAt: string
  expiresAt: string
  sizeBytes?: number
  daysRemaining: number
}

export type ViewType = 'skills' | 'sync' | 'trash' | 'local-scan'
export type GroupBy = 'none' | 'scope' | 'source' | 'category'
