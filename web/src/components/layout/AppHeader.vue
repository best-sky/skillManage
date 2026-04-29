<template>
  <header class="top-header">
    <div class="brand" @click="$emit('about')">
      <div class="seal" aria-hidden="true">技</div>
      <div class="brand-text">
        <h1>技能管理</h1>
        <span v-if="lastUpdate" class="last-update">{{ lastUpdate }} 更新</span>
      </div>
    </div>

    <div class="header-center">
      <a-segmented
        :value="currentView"
        :options="viewOptions"
        @change="(val: any) => $emit('viewChange', val)"
        class="view-switcher"
      />
    </div>

    <div class="header-right">
      <div v-if="currentView === 'skills'" class="search-wrap">
        <input
          class="search-input"
          type="search"
          placeholder="搜索技能路径、标签…"
          :value="searchValue"
          @input="onSearchInput"
        />
        <IconFont name="search" :size="14" class="search-icon-svg" />
      </div>
      <button class="scan-btn" :disabled="loading" @click="$emit('scan')">
        {{ loading ? '扫描中…' : '扫描' }}
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import IconFont from '../common/IconFont.vue'

const props = defineProps<{
  currentView: string
  loading: boolean
  lastUpdate: string | null
  trashCount: number
  searchText: string
}>()

const emit = defineEmits<{
  viewChange: [view: string]
  search: [query: string]
  scan: []
  about: []
}>()

const searchValue = ref(props.searchText)
watch(() => props.searchText, (v) => { searchValue.value = v })

const onSearchInput = (e: Event) => {
  const val = (e.target as HTMLInputElement).value
  searchValue.value = val
  emit('search', val)
}

const viewOptions = computed(() => [
  { label: 'Skills', value: 'skills' },
  { label: '本地扫描', value: 'local-scan' },
  { label: '同步', value: 'sync' },
  { label: `回收站${props.trashCount > 0 ? ` (${props.trashCount})` : ''}`, value: 'trash' },
])
</script>

<style scoped>
.top-header {
  background: rgba(252, 249, 245, 0.92);
  border-bottom: 1px solid var(--line);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  padding: 12px 28px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.seal {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 2px solid var(--accent);
  background: radial-gradient(circle at 35% 30%, #FFFDF9 0%, #F5EDE8 100%);
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 21px;
  color: var(--accent);
  letter-spacing: -0.05em;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.7), 0 1px 3px rgba(155,44,44,.12);
  transition: transform 0.5s var(--spring), box-shadow 0.3s;
  flex-shrink: 0;
}

.seal:hover {
  transform: rotate(15deg) scale(1.08);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.7), 0 4px 12px rgba(155,44,44,.2);
}

.brand-text h1 {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 1.15rem;
  letter-spacing: 0.12em;
  margin: 0;
  color: var(--ink);
  line-height: 1.3;
}

.last-update {
  font-size: 11px;
  color: var(--muted);
  line-height: 1;
}

.header-center {
  flex-shrink: 0;
}

.header-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.search-wrap {
  position: relative;
}

.search-input {
  width: min(260px, 100%);
  padding: 9px 14px 9px 36px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--card);
  font-family: inherit;
  font-size: 13px;
  color: var(--ink);
  box-shadow: var(--shadow);
  outline: none;
  transition: border-color 0.3s, box-shadow 0.4s var(--smooth), width 0.4s var(--smooth);
}

.search-input::placeholder {
  color: var(--muted);
}

.search-input:focus {
  border-color: rgba(155, 44, 44, 0.35);
  box-shadow: 0 4px 20px rgba(45, 42, 38, 0.08), 0 0 0 3px rgba(155, 44, 44, 0.08);
  width: 300px;
}

.search-icon-svg {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted);
  pointer-events: none;
  transition: color 0.3s;
}

.search-input:focus ~ .search-icon-svg {
  color: var(--accent);
}

.scan-btn {
  padding: 9px 20px;
  border-radius: 999px;
  border: 1px solid var(--accent);
  background: transparent;
  color: var(--accent);
  font-family: var(--font-serif);
  font-size: 13px;
  cursor: pointer;
  letter-spacing: 0.08em;
  transition: background 0.3s, color 0.3s, transform 0.3s var(--spring), box-shadow 0.3s;
}

.scan-btn:hover:not(:disabled) {
  background: var(--accent);
  color: #fff;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(155, 44, 44, 0.2);
}

.scan-btn:active:not(:disabled) {
  transform: translateY(0) scale(0.97);
}

.scan-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.view-switcher :deep(.ant-segmented) {
  background: rgba(45, 42, 38, 0.04);
}

.view-switcher :deep(.ant-segmented-item-selected) {
  background: var(--card);
}
</style>
