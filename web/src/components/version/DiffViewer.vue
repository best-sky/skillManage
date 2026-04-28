<template>
  <div class="diff-viewer">
    <div class="diff-header">
      <span>{{ diff.oldVersion.skillName }} — 版本对比</span>
    </div>
    <div class="diff-content">
      <div
        v-for="(line, idx) in diff.lines"
        :key="idx"
        class="diff-line"
        :class="{
          'diff-line--add': line.type === 'add',
          'diff-line--remove': line.type === 'remove',
          'diff-line--same': line.type === 'same',
        }"
      >
        <span class="line-num old">{{ line.lineNumber.old ?? '' }}</span>
        <span class="line-num new">{{ line.lineNumber.new ?? '' }}</span>
        <span class="line-sign">{{ line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' ' }}</span>
        <span class="line-text">{{ line.content }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DiffResult } from '../../types'

defineProps<{
  diff: DiffResult
}>()
</script>

<style scoped>
.diff-viewer {
  border: 1px solid var(--line, rgba(45, 42, 38, 0.08));
  border-radius: 6px;
  overflow: hidden;
}

.diff-header {
  padding: 8px 12px;
  background: var(--bg, #F5F0EB);
  border-bottom: 1px solid var(--line, rgba(45, 42, 38, 0.08));
  font-size: 13px;
  font-weight: 500;
  color: var(--ink, #2D2A26);
}

.diff-content {
  max-height: 500px;
  overflow-y: auto;
  font-family: 'SF Mono', 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  background: var(--card, #FFFDF9);
}

.diff-line {
  display: flex;
  padding: 0 8px;
  min-height: 20px;
}

.diff-line--add {
  background: rgba(56, 161, 105, 0.08);
}

.diff-line--remove {
  background: rgba(197, 48, 48, 0.06);
}

.line-num {
  width: 40px;
  text-align: right;
  padding-right: 8px;
  color: var(--muted, #8A8580);
  opacity: 0.5;
  user-select: none;
  flex-shrink: 0;
}

.line-sign {
  width: 16px;
  text-align: center;
  color: var(--muted, #8A8580);
  user-select: none;
  flex-shrink: 0;
}

.diff-line--add .line-sign { color: #38a169; font-weight: 700; }
.diff-line--remove .line-sign { color: #c53030; font-weight: 700; }

.line-text {
  white-space: pre;
  flex: 1;
  min-width: 0;
  color: var(--ink, #2D2A26);
}
</style>
