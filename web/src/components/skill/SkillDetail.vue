<template>
  <a-drawer
    :open="!!skill"
    :title="`/${skill?.name || ''}`"
    placement="right"
    :width="680"
    @close="$emit('close')"
    class="skill-detail-drawer"
  >
    <div v-if="skill">
      <div class="detail-header">
        <div class="detail-meta">
          <a-tag :color="SCOPE_COLORS[skill.scope]">{{ SCOPE_LABELS[skill.scope] }}</a-tag>
          <a-tag :color="SOURCE_COLORS[skill.source]">{{ SOURCE_LABELS[skill.source] }}</a-tag>
          <a-tag v-if="skill.category && skill.category !== 'other'" :color="getCategoryMeta(skill.category).color">
            <IconFont :name="getCategoryMeta(skill.category).icon" :size="12" style="margin-right: 4px" />
            {{ getCategoryMeta(skill.category).name }}
          </a-tag>
        </div>

        <div class="detail-actions">
          <a-switch
            v-model:checked="skill.enabled"
            checked-children="启用"
            un-checked-children="禁用"
            @change="(checked: boolean) => $emit('toggle', skill, checked)"
          />
        </div>
      </div>

      <a-descriptions :column="1" bordered size="small" class="detail-info">
        <a-descriptions-item label="路径">
          <a-typography-text code copyable>{{ skill.path }}</a-typography-text>
        </a-descriptions-item>
        <a-descriptions-item v-if="skill.realPath !== skill.path" label="真实路径">
          <a-typography-text code>{{ skill.realPath }}</a-typography-text>
        </a-descriptions-item>
        <a-descriptions-item v-if="skill.projectName" label="所属项目">
          {{ skill.projectName }}
        </a-descriptions-item>
        <a-descriptions-item v-if="skill.frontmatter?.model" label="模型">
          {{ skill.frontmatter.model }}
        </a-descriptions-item>
        <a-descriptions-item v-if="skill.frontmatter?.['allowed-tools']" label="允许工具">
          {{ skill.frontmatter['allowed-tools'] }}
        </a-descriptions-item>
        <a-descriptions-item label="最后修改">
          {{ skill.lastModified }}
        </a-descriptions-item>
      </a-descriptions>

      <a-tabs default-active-key="content" class="detail-tabs">
        <a-tab-pane key="content" tab="内容">
          <div v-if="!editing" class="content-view">
            <a-button type="primary" size="small" @click="startEdit" style="margin-bottom: 12px">
              编辑内容
            </a-button>
            <pre class="skill-content">{{ skill.content }}</pre>
          </div>
          <div v-else class="content-edit">
            <a-textarea
              v-model:value="editContent"
              :auto-size="{ minRows: 15, maxRows: 40 }"
              class="edit-textarea"
            />
            <div class="edit-actions">
              <a-button type="primary" :loading="saving" @click="saveContent">保存</a-button>
              <a-button @click="cancelEdit">取消</a-button>
            </div>
          </div>
        </a-tab-pane>

        <a-tab-pane key="versions" tab="版本历史">
          <VersionHistory :skill="skill" />
        </a-tab-pane>

        <a-tab-pane key="frontmatter" tab="Frontmatter">
          <a-descriptions :column="1" bordered size="small">
            <a-descriptions-item v-for="(value, key) in skill.frontmatter" :key="key" :label="String(key)">
              {{ value }}
            </a-descriptions-item>
          </a-descriptions>
        </a-tab-pane>
      </a-tabs>

      <div class="drawer-footer">
        <a-space>
          <a-button @click="moveModalOpen = true">
            复制/移动
          </a-button>
          <a-popconfirm
            title="确定删除该 Skill 吗？"
            description="将移到回收站，7 天内可恢复。"
            ok-text="删除"
            cancel-text="取消"
            ok-type="danger"
            @confirm="$emit('delete', skill)"
          >
            <a-button danger>删除</a-button>
          </a-popconfirm>
        </a-space>
      </div>
    </div>

    <!-- 复制/移动弹窗 -->
    <SkillMoveModal
      :open="moveModalOpen"
      :skill="skill"
      :projects="projects"
      :stats="stats"
      @close="moveModalOpen = false"
      @confirm="handleMoveConfirm"
    />
  </a-drawer>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import IconFont from '../common/IconFont.vue'
import { message } from 'ant-design-vue'
import type { Skill, Project, Stats } from '../../types'
import { SCOPE_LABELS, SCOPE_COLORS, SOURCE_LABELS, SOURCE_COLORS, getCategoryMeta } from '../../utils/agents'
import VersionHistory from '../version/VersionHistory.vue'
import SkillMoveModal from './SkillMoveModal.vue'

const props = defineProps<{
  skill: Skill | null
  projects: Project[]
  stats: Stats
}>()

const emit = defineEmits<{
  close: []
  toggle: [skill: Skill, enabled: boolean]
  saveContent: [skill: Skill, content: string]
  copy: [skill: Skill, agent: string, targetScope: string, projectPath?: string]
  move: [skill: Skill, agent: string, targetScope: string, projectPath?: string]
  delete: [skill: Skill]
}>()

const editing = ref(false)
const editContent = ref('')
const saving = ref(false)
const moveModalOpen = ref(false)

watch(() => props.skill, () => {
  editing.value = false
  editContent.value = ''
  moveModalOpen.value = false
})

const startEdit = () => {
  if (props.skill) {
    editContent.value = props.skill.content
    editing.value = true
  }
}

const cancelEdit = () => {
  editing.value = false
}

const saveContent = async () => {
  if (!props.skill) return
  saving.value = true
  try {
    emit('saveContent', props.skill, editContent.value)
    editing.value = false
    message.success('保存成功')
  } catch {
    message.error('保存失败')
  } finally {
    saving.value = false
  }
}

const handleMoveConfirm = (action: 'copy' | 'move', agent: string, targetScope: string, projectPath?: string) => {
  if (!props.skill) return
  moveModalOpen.value = false

  if (action === 'copy') {
    emit('copy', props.skill, agent, targetScope, projectPath)
  } else {
    emit('move', props.skill, agent, targetScope, projectPath)
  }
}
</script>

<style scoped>
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.detail-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.detail-info {
  margin-bottom: 16px;
}

.detail-tabs {
  margin-top: 8px;
}

.skill-content {
  background: var(--bg, #F5F0EB);
  border: 1px solid var(--line, rgba(45, 42, 38, 0.08));
  border-radius: 6px;
  padding: 16px;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 500px;
  overflow-y: auto;
  margin: 0;
  color: var(--ink, #2D2A26);
}

.edit-textarea {
  font-family: 'SF Mono', 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 13px;
}

.edit-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--line, rgba(45, 42, 38, 0.08));
}
</style>
