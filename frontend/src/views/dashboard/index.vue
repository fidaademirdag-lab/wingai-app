<script setup lang="ts">
import { computed, reactive, ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useScriptCreatorStore } from '../../stores/scriptCreator'
import type { ProductInfo } from '../../types'
import { listProjects } from '../../api/projects'
import type { ProjectSummary } from '../../api/projects'

const router = useRouter()
const store = useScriptCreatorStore()
const recentProjects = ref<Array<{
  id: string
  title: string
  desc: string
  status: 'done' | 'progress' | 'draft'
  st: string
  tmpl: string
  date: string
  shots: number
}>>([])
const recentLoading = ref(false)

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

function mapProjectToDisplay(p: ProjectSummary) {
  const stage = p.generation_stage || 'script'
  let status: 'done' | 'progress' | 'draft' = 'draft'
  let st = '草稿'
  if (stage === 'export' || stage === 'videos' || p.videos_ready > 0) {
    status = 'done'
    st = '已完成'
  } else if (stage === 'keyframes' || p.keyframes_ready > 0) {
    status = 'progress'
    st = '生成中'
  }
  const dur = p.total_duration ? `${Math.round(p.total_duration)}秒` : ''
  return {
    id: p.project_id,
    title: p.title || p.project_id,
    desc: p.topic ? `${p.topic} · ${dur}` : dur || '脚本创作',
    status,
    st,
    tmpl: p.topic || '脚本',
    date: formatRelativeTime(p.created_at),
    shots: p.shot_count || 0,
  }
}

async function fetchRecentProjects() {
  recentLoading.value = true
  try {
    const list = (await listProjects()) as unknown as ProjectSummary[] | undefined
    recentProjects.value = (list || []).slice(0, 6).map(mapProjectToDisplay)
  } catch {
    recentProjects.value = []
  } finally {
    recentLoading.value = false
  }
}

function openProject(projectId: string) {
  router.push({ path: '/script-creator', query: { project_id: projectId } })
}

onMounted(() => fetchRecentProjects())
const quickDialogVisible = ref(false)
const quickSubmitting = ref(false)
const creativeEnhance = ref(true)

const industryOptions = [
  { label: '美妆护肤', value: '美妆护肤' },
  { label: '食品保健', value: '食品保健' },
  { label: '数码3C', value: '数码3C' },
  { label: '服装鞋包', value: '服装鞋包' },
  { label: '家居生活', value: '家居生活' },
  { label: '教育培训', value: '教育培训' },
  { label: '母婴', value: '母婴' },
  { label: '其他', value: '其他' },
]

const durationOptions = [
  { label: '30秒', value: 30 },
  { label: '60秒', value: 60 },
  { label: '2分钟', value: 120 },
  { label: '3分钟', value: 180 },
]

const quickForm = reactive({
  product_name: '',
  category: '美妆护肤',
  targetDuration: 30,
})

const canSubmitQuick = computed(() => quickForm.product_name.trim().length > 0)

function openQuickDialog() {
  quickDialogVisible.value = true
}

function closeQuickDialog() {
  if (!quickSubmitting.value) {
    quickDialogVisible.value = false
  }
}

function goDeepCreate() {
  store.reset()
  store.mode = 'deep'
  router.push('/script-creator')
}

async function submitQuickCreate() {
  if (!canSubmitQuick.value) {
    ElMessage.warning('请先填写产品名称')
    return
  }

  quickSubmitting.value = true
  try {
    store.reset()
    // 创意增强开启 → 数据驱动模式（分析爆款+评论+创意）；关闭 → 快速模式
    store.mode = creativeEnhance.value ? 'data_driven' : 'quick'
    store.targetDuration = quickForm.targetDuration

    const productInfo: ProductInfo = {
      product_name: quickForm.product_name.trim(),
      category: quickForm.category,
      price_range: '',
      core_features: [],
      target_audience: '',
      use_cases: [],
      differentiators: creativeEnhance.value
        ? ['创意增强偏好：允许更强钩子、更新鲜的表达和更明显的情绪起伏']
        : [],
      brand_tone: '',
      raw_content: '',
    }

    store.productInfo = productInfo
    quickDialogVisible.value = false

    await router.push('/script-creator')
    // 创意增强开启调用数据驱动调研，关闭调用快速生成
    if (creativeEnhance.value) {
      await store.startDataDrivenResearch()
    } else {
      await store.startResearch()
    }
  } catch (error: any) {
    ElMessage.error(error?.response?.data?.detail || error?.message || '生成脚本失败')
  } finally {
    quickSubmitting.value = false
  }
}
</script>

<template>
  <div class="dash-wrap">
    <div class="dash-inner">
      <!-- Hero -->
      <div class="dash-hero">
        <div class="dash-hero-t"><span>Wing AI</span> · 一站式内容创作</div>
        <div class="dash-hero-d">从脚本创作到数字人生成，从排期发布到数据复盘，全链路AI赋能</div>
      </div>

      <!-- Bento Grid -->
      <div class="bento">
        <!-- AI创作 - main hero card -->
        <div class="bn-main">
          <div class="bn-main-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            核心功能
          </div>
          <div class="bn-main-t">智能创作</div>
          <div class="bn-main-d">AI一键生成爆款短视频脚本，从灵感到分镜全流程覆盖</div>
          <div class="bn-modes">
            <div class="bn-mode" @click="openQuickDialog()">
              <div class="bn-mode-ic">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              </div>
              <div class="bn-mode-t">快速模式</div>
              <div class="bn-mode-d">30秒生成脚本，填写信息即可</div>
            </div>
            <div class="bn-mode" @click="goDeepCreate()">
              <div class="bn-mode-ic">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><line x1="12" y1="7" x2="12" y2="11"/></svg>
              </div>
              <div class="bn-mode-t">深度定制</div>
              <div class="bn-mode-d">AI顾问对话式深度挖掘需求</div>
            </div>
          </div>
        </div>

        <!-- IP工作室 -->
        <div class="bn-card bn-ip" @click="router.push('/ip-studio')">
          <div class="bn-card-top">
            <div class="bn-card-ic">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
            <div class="bn-card-nm">IP工作室</div>
            <div class="bn-card-arrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>
          <div class="bn-card-d">AI深度访谈生成专属人设，让脚本带有你的个人风格</div>
          <div class="bn-card-tags">
            <span>AI访谈</span><span>人设画像</span><span>风格融合</span>
          </div>
        </div>

        <!-- 模板库 -->
        <div class="bn-card bn-tmpl" @click="router.push('/templates')">
          <div class="bn-card-top">
            <div class="bn-card-ic">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
            </div>
            <div class="bn-card-nm">模板库</div>
            <div class="bn-card-arrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>
          <div class="bn-card-d">50+爆款脚本模板，一键复用千万级变现逻辑</div>
          <div class="bn-card-tags">
            <span>KOL风格</span><span>营销方法论</span><span>行业专属</span>
          </div>
        </div>

        <!-- 爆款深度解析 -->
        <div class="bn-card bn-hot" @click="router.push('/hotbreak')">
          <div class="bn-card-top">
            <div class="bn-card-ic">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </div>
            <div class="bn-card-nm">爆款深度解析</div>
            <div class="bn-card-arrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>
          <div class="bn-card-d">一键提取爆款视频文案，深度拆解脚本结构，生成复刻脚本</div>
          <div class="bn-card-tags">
            <span>视频结构</span><span>情绪曲线</span><span>爆款逻辑</span>
          </div>
        </div>

        <!-- 360° 定位 -->
        <div class="bn-card bn-pos" @click="router.push('/pos360')">
          <div class="bn-card-top">
            <div class="bn-card-ic">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
            </div>
            <div class="bn-card-nm">360° 行业定位分析</div>
            <div class="bn-card-arrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>
          <div class="bn-card-d">AI帮你找准内容方向，分析竞品策略</div>
          <div class="bn-card-tags">
            <span>用户需求</span><span>竞品拆解</span><span>内容策略</span>
          </div>
        </div>
      </div>

      <!-- Recent projects section -->
      <div style="margin-top: 32px;">
        <div class="sh">
          <div class="sh-t">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            最近项目
          </div>
          <div class="sh-l" @click="router.push('/project-list')">
            查看全部
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </div>
        </div>
        <div class="pg">
          <template v-if="recentLoading">
            <div v-for="i in 3" :key="i" class="pj fn" style="opacity:0.6;">
              <div class="pj-tp"><span class="pj-tg">加载中</span></div>
              <div class="pj-t">加载中...</div>
              <div class="pj-d">-</div>
              <div class="pj-m"><span class="pj-mi">-</span><span class="pj-mi">-</span></div>
            </div>
          </template>
          <template v-else>
            <div v-for="p in recentProjects" :key="p.id" class="pj fn" @click="openProject(p.id)">
              <div class="pj-tp">
                <span class="pj-tg">{{ p.tmpl }}</span>
                <span class="pj-s" :class="p.status">{{ p.st }}</span>
              </div>
              <div class="pj-t">{{ p.title }}</div>
              <div class="pj-d">{{ p.desc }}</div>
              <div class="pj-m">
                <span class="pj-mi">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  {{ p.date }}
                </span>
                <span class="pj-mi">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  {{ p.shots }}个镜头
                </span>
              </div>
            </div>
          </template>

          <!-- New project card -->
          <div class="pj fn" style="border-style:dashed;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:120px;" @click="router.push('/script-creator')">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span style="font-size:12px;color:var(--t3);font-weight:500;">新建项目</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <el-dialog
    v-model="quickDialogVisible"
    width="640px"
    :show-close="false"
    :close-on-click-modal="!quickSubmitting"
    class="quick-create-dialog"
    align-center
  >
    <template #header>
      <div class="qc-header">
        <div class="qc-title-wrap">
          <div class="qc-title-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          </div>
          <div class="qc-title-group">
            <div class="qc-title">新建脚本</div>
            <div class="qc-subtitle">填写产品信息</div>
          </div>
        </div>
      </div>
    </template>

    <div class="qc-body">
      <div class="qc-field">
        <label class="qc-label">产品名称</label>
        <el-input
          v-model="quickForm.product_name"
          size="large"
          placeholder="请输入产品名称"
          maxlength="50"
          clearable
        />
      </div>

      <div class="qc-field">
        <label class="qc-label">品类</label>
        <div class="qc-chip-group">
          <button
            v-for="item in industryOptions"
            :key="item.value"
            type="button"
            class="qc-chip"
            :class="{ active: quickForm.category === item.value }"
            @click="quickForm.category = item.value"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <div class="qc-field">
        <label class="qc-label">视频时长</label>
        <div class="qc-chip-group">
          <button
            v-for="item in durationOptions"
            :key="item.value"
            type="button"
            class="qc-chip qc-chip-duration"
            :class="{ active: quickForm.targetDuration === item.value }"
            @click="quickForm.targetDuration = item.value"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <div class="qc-enhance">
        <div>
          <div class="qc-enhance-title">创意增强</div>
          <div class="qc-enhance-desc">开启：分析爆款视频+评论+创意生成脚本（约3-5分钟）；关闭：快速生成脚本（秒出结果）</div>
        </div>
        <el-switch v-model="creativeEnhance" />
      </div>
    </div>

    <template #footer>
      <div class="qc-footer">
        <el-button size="large" @click="closeQuickDialog" :disabled="quickSubmitting">上一步</el-button>
        <el-button
          type="primary"
          size="large"
          :loading="quickSubmitting"
          :disabled="!canSubmitQuick"
          @click="submitQuickCreate"
        >
          生成脚本
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>


<style scoped>
.quick-create-dialog :deep(.el-dialog) {
  border-radius: 24px;
  padding: 6px 8px 10px;
}

.quick-create-dialog :deep(.el-dialog__header) {
  margin-right: 0;
  padding: 12px 16px 0;
}

.quick-create-dialog :deep(.el-dialog__body) {
  padding: 10px 16px 6px;
}

.quick-create-dialog :deep(.el-dialog__footer) {
  padding: 8px 16px 16px;
}

.qc-header {
  display: flex;
  align-items: center;
}

.qc-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.qc-title-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--p), var(--pl));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qc-title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.qc-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--t1);
}

.qc-subtitle {
  font-size: 13px;
  color: var(--t3);
}

.qc-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.qc-field {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qc-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--t2);
}

.qc-chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.qc-chip {
  border: 1px solid var(--b);
  background: #fff;
  color: var(--t2);
  border-radius: 999px;
  padding: 8px 14px;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  transition: all .2s ease;
}

.qc-chip:hover {
  border-color: var(--p);
  color: var(--p);
}

.qc-chip.active {
  border-color: var(--p);
  background: var(--p);
  color: #fff;
  box-shadow: 0 8px 20px rgba(124, 58, 237, 0.16);
}

.qc-chip-duration {
  min-width: 70px;
  justify-content: center;
}

.qc-enhance {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--s2);
  border: 1px solid var(--bl);
}

.qc-enhance-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--t1);
  margin-bottom: 4px;
}

.qc-enhance-desc {
  font-size: 12px;
  color: var(--t3);
  line-height: 1.6;
}

.qc-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
