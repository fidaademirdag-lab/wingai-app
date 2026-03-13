<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Loading } from '@element-plus/icons-vue'
import { listProjects } from '../../api/projects'
import type { ProjectSummary } from '../../api/projects'

const router = useRouter()
const projects = ref<ProjectSummary[]>([])
const loading = ref(false)

function formatRelativeTime(iso: string | null): string {
  if (!iso) return '-'
  const d = new Date(iso)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}天前`
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400 / 7)}周前`
  return d.toLocaleDateString()
}

function getStatusInfo(p: ProjectSummary) {
  const stage = p.generation_stage || 'script'
  if (stage === 'export' || stage === 'videos' || p.videos_ready > 0) {
    return { status: 'done' as const, label: '已完成' }
  }
  if (stage === 'keyframes' || p.keyframes_ready > 0) {
    return { status: 'progress' as const, label: '生成中' }
  }
  return { status: 'draft' as const, label: '草稿' }
}

function openProject(projectId: string) {
  router.push({ path: '/script-creator', query: { project_id: projectId } })
}

async function fetchProjects() {
  loading.value = true
  try {
    const list = (await listProjects()) as unknown as ProjectSummary[] | undefined
    projects.value = list || []
  } catch {
    projects.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => fetchProjects())
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <h1>项目列表</h1>
      <p>管理所有视频项目</p>
    </div>

    <div v-if="loading" style="text-align: center; padding: 60px 0;">
      <el-icon class="is-loading" :size="40" style="color: var(--p);"><Loading /></el-icon>
      <p style="margin-top: 12px; color: var(--t3);">加载项目中...</p>
    </div>

    <div v-else-if="!projects.length" style="padding: 60px 0;">
      <el-empty description="暂无项目，去智能创作创建一个吧">
        <el-button type="primary" @click="router.push('/dashboard')">前往创作</el-button>
      </el-empty>
    </div>

    <div v-else class="project-grid">
      <div
        v-for="p in projects"
        :key="p.project_id"
        class="pj fn"
        @click="openProject(p.project_id)"
      >
        <div class="pj-tp">
          <span class="pj-tg">{{ p.topic || '脚本' }}</span>
          <span class="pj-s" :class="getStatusInfo(p).status">{{ getStatusInfo(p).label }}</span>
        </div>
        <div class="pj-t">{{ p.title || p.project_id }}</div>
        <div class="pj-d">
          {{ p.total_duration ? `${Math.round(p.total_duration)}秒` : '' }}
          {{ p.topic ? ` · ${p.topic}` : '' }}
        </div>
        <div class="pj-m">
          <span class="pj-mi">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            {{ formatRelativeTime(p.created_at) }}
          </span>
          <span class="pj-mi">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
            </svg>
            {{ p.shot_count }}个镜头
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 16px;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 22px;
  font-weight: 700;
  color: var(--t1);
  margin: 0 0 6px 0;
}

.page-header p {
  font-size: 14px;
  color: var(--t3);
  margin: 0;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.pj {
  background: var(--s);
  border-radius: var(--rl);
  padding: 18px;
  border: 1px solid var(--bl);
  cursor: pointer;
  transition: var(--tr);
}

.pj:hover {
  border-color: var(--pl);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
  transform: translateY(-2px);
}

.pj-tp {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.pj-tg {
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 4px;
  background: #fff7ed;
  color: var(--o);
  font-weight: 600;
}

.pj-s {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 10px;
}

.pj-s.done {
  background: #ecfdf5;
  color: var(--g);
}

.pj-s.progress {
  background: #fef3c7;
  color: var(--w);
}

.pj-s.draft {
  background: var(--s3);
  color: var(--t3);
}

.pj-t {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 3px;
}

.pj-d {
  font-size: 11px;
  color: var(--t3);
  margin-bottom: 12px;
}

.pj-m {
  display: flex;
  gap: 10px;
  font-size: 11px;
  color: var(--t3);
}

.pj-mi {
  display: flex;
  align-items: center;
  gap: 3px;
}
</style>
