import { ref, computed } from 'vue'
import type { Skill, Stats, Project, ConflictGroup, CategorySummary } from '../types'

const allSkills = ref<Skill[]>([])
const skills = ref<Skill[]>([])
const stats = ref<Stats>({ total: 0, global: 0, project: 0, bySource: {}, byAgent: {}, byCategory: {} })
const projects = ref<Project[]>([])
const conflicts = ref<ConflictGroup[]>([])
const categories = ref<CategorySummary[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

export function useSkills() {
  const scan = async () => {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/scan')
      if (!res.ok) throw new Error('扫描失败')
      const data = await res.json()
      allSkills.value = data.skills
      skills.value = data.skills
      stats.value = data.stats
      projects.value = data.projects
      conflicts.value = data.conflicts
      categories.value = data.categories || []
    } catch (e: any) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  const filterSkills = (opts: {
    scope?: string
    source?: string
    agent?: string
    category?: string
    search?: string
    project?: string
  }) => {
    let filtered = [...allSkills.value]

    if (opts.scope && opts.scope !== 'all') {
      filtered = filtered.filter((s) => s.scope === opts.scope)
    }
    if (opts.source && opts.source !== 'all') {
      filtered = filtered.filter((s) => s.source === opts.source)
    }
    if (opts.agent && opts.agent !== 'all') {
      filtered = filtered.filter((s) => s.agent === opts.agent)
    }
    if (opts.category && opts.category !== 'all') {
      filtered = filtered.filter((s) => s.category === opts.category)
    }
    if (opts.project && opts.project !== 'all') {
      filtered = filtered.filter(
        (s) => s.projectPath === opts.project || (opts.project === 'global' && s.scope === 'global'),
      )
    }
    if (opts.search) {
      const q = opts.search.toLowerCase()
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.source.toLowerCase().includes(q),
      )
    }

    skills.value = filtered
  }

  return {
    allSkills: computed(() => allSkills.value),
    skills: computed(() => skills.value),
    stats: computed(() => stats.value),
    projects: computed(() => projects.value),
    conflicts: computed(() => conflicts.value),
    categories: computed(() => categories.value),
    loading: computed(() => loading.value),
    error: computed(() => error.value),
    scan,
    filterSkills,
  }
}
