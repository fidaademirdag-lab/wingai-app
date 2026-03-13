<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useScriptCreatorStore } from '../../../stores/scriptCreator'
import TemplateSelector from './TemplateSelector.vue'

const router = useRouter()
const store = useScriptCreatorStore()

// 有用户消息时即可根据完整对话上下文生成脚本
const canGenerateFromChat = computed(() =>
  store.deepMessages.some((m: { role: string }) => m.role === 'user')
)
const deepInput = ref('')
const deepChatBox = ref<HTMLElement>()
const showTemplateDialog = ref(false)
const selectedQuickCmd = ref<string | null>(null)

const ensureProductInfo = () => {
  if (!store.productInfo) {
    store.productInfo = {
      product_name: '',
      category: '',
      price_range: '',
      core_features: [],
      target_audience: '',
      use_cases: [],
      differentiators: [],
      brand_tone: '',
      raw_content: '',
    }
  }
}

const startDeepChat = async () => {
  store.mode = 'deep'
  store.deepMessages.push({
    role: 'ai',
    content: '你好！我是你的短视频创作顾问。告诉我你想创作什么内容，或者你的产品/服务是什么？',
  })
  await nextTick()
  scrollToBottom()
}

const handleDeepSend = async () => {
  if (!deepInput.value.trim() || store.deepLoading) return
  const msg = deepInput.value
  deepInput.value = ''
  selectedQuickCmd.value = null
  const res = await store.sendDeepChat(msg)
  await nextTick()
  scrollToBottom()
  if (res?.script_ready) {
    ElMessage.success('已检测到生成意图，点击下方按钮生成脚本')
  }
}

const scrollToBottom = () => {
  if (deepChatBox.value) deepChatBox.value.scrollTop = deepChatBox.value.scrollHeight
}

// 快捷指令 - 中间栏
const handleQuickCommand = async (cmd: string) => {
  selectedQuickCmd.value = cmd
  if (cmd === 'inspire') {
    if (!store.productInfo?.product_name) {
      deepInput.value = '帮我找灵感，我的产品是'
      await nextTick()
      return
    }
    await store.getInspirations()
    if (store.deepMessages.length === 0) await startDeepChat()
    await nextTick()
    scrollToBottom()
  } else if (cmd === 'search') {
    deepInput.value = '帮我搜索爆款视频，关键词：'
    await nextTick()
  } else if (cmd === 'analyze') {
    deepInput.value = '帮我分析这个视频 '
    await nextTick()
  }
}

// 聊天气泡内快捷按钮
const handleChatQuickBtn = async (action: string) => {
  if (action === 'hot') {
    await store.sendDeepChat('找抖音热点')
  } else if (action === 'viral') {
    router.push('/hotbreak')
  } else if (action === 'idea') {
    if (!store.productInfo?.product_name) {
      deepInput.value = '获取创作灵感，我的产品是'
      await nextTick()
      return
    }
    await store.getInspirations()
  }
  await nextTick()
  scrollToBottom()
}

const handleInspirationClick = async (ins: any) => {
  deepInput.value = `就用"${ins.angle}"这个角度，Hook用：${ins.suggested_hook}`
  await handleDeepSend()
}

const handleDeepGenerate = async () => {
  await store.generateFromDeepConversation()
  ElMessage.success('脚本生成完成')
}

const handleTemplateSelected = (t: any) => {
  store.selectedTemplate = t
  showTemplateDialog.value = false
}

onMounted(async () => {
  store.mode = 'deep'
  ensureProductInfo()
  if (store.deepMessages.length === 0) {
    await startDeepChat()
  }
})
</script>

<template>
  <div class="ai-creative-layout">
    <!-- 中间栏 -->
    <div class="ai-creative-side">
      <a class="ai-back" @click="router.push('/dashboard')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        返回工作台
      </a>

      <!-- AI 创作顾问 卡片 -->
      <div class="ai-advisor-card">
        <div class="ai-advisor-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
        <div class="ai-advisor-title">AI 创作顾问</div>
        <div class="ai-advisor-desc">对话式深度挖掘你的创作需求</div>
      </div>

      <!-- 快捷指令 -->
      <div class="ai-quick-section">
        <div class="ai-quick-title">快捷指令</div>
        <button
          class="ai-quick-btn"
          :class="{ active: selectedQuickCmd === 'inspire' }"
          @click="handleQuickCommand('inspire')"
        >
          <div class="ai-quick-ic">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>
          </div>
          <div class="ai-quick-t">帮我找灵感</div>
          <div class="ai-quick-d">从热搜挖掘创意角度</div>
        </button>
        <button
          class="ai-quick-btn"
          :class="{ active: selectedQuickCmd === 'search' }"
          @click="handleQuickCommand('search')"
        >
          <div class="ai-quick-ic">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <div class="ai-quick-t">搜索爆款视频</div>
          <div class="ai-quick-d">搜索同类优质内容</div>
        </button>
        <button
          class="ai-quick-btn"
          :class="{ active: selectedQuickCmd === 'analyze' }"
          @click="handleQuickCommand('analyze')"
        >
          <div class="ai-quick-ic">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          </div>
          <div class="ai-quick-t">分析竞品链接</div>
          <div class="ai-quick-d">拆解竞品脚本结构</div>
        </button>
      </div>
    </div>

    <!-- 右侧聊天区 -->
    <div class="ai-chat-area">
      <!-- 顶部欢迎 -->
      <div class="ai-chat-header">
        <div class="ai-chat-avatar">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
        <div class="ai-chat-greeting">
          <div class="ai-chat-greeting-t">你好,我是你的AI创作顾问</div>
          <div class="ai-chat-greeting-d">告诉我你想创作什么内容,或者选择左侧快捷指令开始</div>
        </div>
      </div>

      <!-- 聊天内容 -->
      <div ref="deepChatBox" class="ai-chat-messages">
        <template v-if="store.deepMessages.length > 0">
          <div v-for="(msg, i) in store.deepMessages" :key="i" class="ai-msg-wrap">
            <!-- AI 消息 -->
            <div v-if="msg.role === 'ai'" class="ai-msg ai-msg-ai">
              <div class="ai-msg-avatar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              </div>
              <div class="ai-msg-body">
                <div class="ai-msg-content">{{ msg.content }}</div>
                <!-- 首条消息的快捷按钮 -->
                <div v-if="i === 0" class="ai-msg-btns">
                  <button class="ai-msg-btn blue" @click="handleChatQuickBtn('hot')">找抖音热点</button>
                  <button class="ai-msg-btn yellow" @click="handleChatQuickBtn('viral')">分析爆款案例</button>
                  <button class="ai-msg-btn purple" @click="handleChatQuickBtn('idea')">获取创作灵感</button>
                </div>
                <!-- Tool data -->
                <div v-if="msg.tool_used === 'search_douyin' && msg.tool_data?.videos" class="ai-tool-card">
                  <div class="ai-tool-h">抖音视频搜索结果</div>
                  <div v-for="(v, vi) in msg.tool_data.videos.slice(0, 3)" :key="vi" class="ai-tool-item">{{ v.description?.slice(0, 40) }}...</div>
                </div>
                <div v-if="msg.tool_used === 'search_xiaohongshu' && msg.tool_data?.notes" class="ai-tool-card">
                  <div class="ai-tool-h">小红书笔记</div>
                  <div v-for="(n, ni) in msg.tool_data.notes.slice(0, 3)" :key="ni" class="ai-tool-item">{{ n.title?.slice(0, 30) }}</div>
                </div>
                <div v-if="msg.tool_used === 'get_hot_topics' && msg.tool_data?.topics" class="ai-tool-card ai-tool-hot">
                  <div class="ai-tool-h">当前抖音热搜Top10:</div>
                  <div v-for="(t, ti) in msg.tool_data.topics.slice(0, 10)" :key="ti" class="ai-tool-item">{{ t.position }}. {{ t.title }}</div>
                </div>
                <div v-if="msg.tool_used === 'inspiration' && msg.tool_data?.inspirations" class="ai-inspiration-cards">
                  <div
                    v-for="(ins, ii) in msg.tool_data.inspirations" :key="ii"
                    class="ai-inspiration-card"
                    @click="handleInspirationClick(ins)"
                  >
                    <div class="ai-ins-angle">{{ ins.angle }}</div>
                    <div class="ai-ins-hook">{{ ins.suggested_hook }}</div>
                  </div>
                </div>
              </div>
            </div>
            <!-- 用户消息 -->
            <div v-else class="ai-msg ai-msg-user">
              <div class="ai-msg-content user">{{ msg.content }}</div>
            </div>
          </div>

          <div v-if="store.deepLoading" class="ai-msg ai-msg-ai">
            <div class="ai-msg-avatar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
            <div class="ai-msg-body"><div class="ai-msg-content" style="color:var(--t3)">思考中...</div></div>
          </div>
        </template>
      </div>

      <!-- 输入区 -->
      <div class="ai-input-bar">
        <button class="ai-input-mic" title="语音输入">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
        </button>
        <input
          v-model="deepInput"
          type="text"
          class="ai-input"
          placeholder="聊聊你的创意想法..."
          :disabled="store.deepLoading"
          @keyup.enter="handleDeepSend"
        />
        <button class="ai-input-send" @click="handleDeepSend" :disabled="!deepInput.trim() || store.deepLoading">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
        </button>
      </div>

      <!-- 根据对话生成脚本 - 全宽按钮，位于输入区下方 -->
      <div v-if="canGenerateFromChat" class="ai-generate-bar">
        <button class="ai-generate-btn" @click="handleDeepGenerate" :disabled="store.loading">
          <svg class="ai-generate-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          {{ store.loading ? '生成中...' : '根据对话生成脚本' }}
        </button>
      </div>
    </div>
  </div>

  <TemplateSelector v-model="showTemplateDialog" @select="handleTemplateSelected" />
</template>

<style scoped>
.ai-creative-layout {
  display: flex;
  height: calc(100vh - 52px);
  overflow: hidden;
  background: var(--s2);
}

.ai-creative-side {
  width: 280px;
  min-width: 280px;
  padding: 20px 16px;
  background: var(--s);
  border-right: 1px solid var(--bl);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ai-back {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--t3);
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s;
}
.ai-back:hover { color: var(--p); }

.ai-advisor-card {
  background: linear-gradient(135deg, #F5F0FF 0%, #EDE9FE 50%, #DDD6FE 100%);
  border: 1px solid #DDD6FE;
  border-radius: 16px;
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.ai-advisor-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(124, 58, 237, 0.15);
  color: var(--p);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
}

.ai-advisor-title {
  font-size: 18px;
  font-weight: 800;
  color: var(--pd);
  margin-bottom: 6px;
}

.ai-advisor-desc {
  font-size: 12px;
  color: var(--t2);
  line-height: 1.5;
}

.ai-quick-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ai-quick-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--t2);
  margin-bottom: 4px;
}

.ai-quick-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid var(--bl);
  background: var(--s);
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  font-family: inherit;
}
.ai-quick-btn:hover {
  border-color: var(--pl);
  background: var(--pbg);
}
.ai-quick-btn.active {
  border-color: var(--p);
  background: var(--pbg);
  box-shadow: 0 2px 8px rgba(124, 58, 237, 0.15);
}

.ai-quick-ic {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--pbg);
  color: var(--p);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ai-quick-t {
  font-size: 14px;
  font-weight: 700;
  color: var(--t1);
}

.ai-quick-d {
  font-size: 11px;
  color: var(--t3);
  line-height: 1.4;
}

/* 聊天区 */
.ai-chat-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--s2);
}

.ai-chat-header {
  padding: 24px 28px 16px;
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.ai-chat-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #F5F0FF, #EDE9FE);
  color: var(--p);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ai-chat-greeting-t {
  font-size: 22px;
  font-weight: 800;
  color: var(--t1);
  margin-bottom: 6px;
}

.ai-chat-greeting-d {
  font-size: 13px;
  color: var(--t3);
  line-height: 1.5;
}

.ai-chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 0 28px 16px;
}
.ai-chat-messages::-webkit-scrollbar { width: 5px; }
.ai-chat-messages::-webkit-scrollbar-thumb { background: var(--b); border-radius: 3px; }

.ai-msg-wrap {
  margin-bottom: 20px;
}

.ai-msg {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.ai-msg-user {
  justify-content: flex-end;
}

.ai-msg-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #F5F0FF, #EDE9FE);
  color: var(--p);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ai-msg-body {
  flex: 1;
  max-width: 85%;
}

.ai-msg-content {
  background: var(--s);
  border: 1px solid var(--bl);
  border-radius: 2px 14px 14px 14px;
  padding: 14px 18px;
  font-size: 14px;
  color: var(--t1);
  line-height: 1.7;
  white-space: pre-line;
  box-shadow: 0 1px 4px rgba(0,0,0,0.04);
}

.ai-msg-content.user {
  background: linear-gradient(135deg, var(--p), var(--pl));
  color: #fff;
  border-radius: 14px 2px 14px 14px;
  border: none;
}

.ai-msg-btns {
  display: flex;
  gap: 10px;
  margin-top: 14px;
  flex-wrap: wrap;
}

.ai-msg-btn {
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  font-family: inherit;
  color: #fff;
  transition: transform 0.2s;
}
.ai-msg-btn:hover { transform: translateY(-1px); }
.ai-msg-btn.blue { background: #3B82F6; }
.ai-msg-btn.yellow { background: #F59E0B; }
.ai-msg-btn.purple { background: var(--p); }

.ai-tool-card {
  margin-top: 10px;
  padding: 12px 14px;
  background: #f0f7ff;
  border: 1px solid #d9ecff;
  border-radius: 10px;
  font-size: 13px;
}
.ai-tool-h { font-weight: 700; color: #409eff; margin-bottom: 6px; font-size: 12px; }
.ai-tool-item { padding: 4px 0; color: var(--t2); }

.ai-inspiration-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}
.ai-inspiration-card {
  flex: 1;
  min-width: 160px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #fff7e6, #fff1cc);
  border: 1px solid #ffd666;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
}
.ai-inspiration-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 214, 102, 0.3);
}
.ai-ins-angle { font-weight: 700; font-size: 13px; color: #d48806; margin-bottom: 4px; }
.ai-ins-hook { font-size: 12px; color: #fa8c16; font-style: italic; }

.ai-input-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 28px 24px;
  background: var(--s);
  border-top: 1px solid var(--bl);
}

.ai-input-mic {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--bl);
  background: var(--s);
  color: var(--t3);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}
.ai-input-mic:hover {
  border-color: var(--pl);
  color: var(--p);
}

.ai-input {
  flex: 1;
  padding: 12px 18px;
  border: 1.5px solid var(--bl);
  border-radius: 20px;
  font-size: 14px;
  font-family: inherit;
  color: var(--t1);
  background: var(--s2);
  transition: all 0.2s;
}
.ai-input:focus {
  outline: none;
  border-color: var(--p);
  box-shadow: 0 0 0 3px var(--pg);
}
.ai-input::placeholder { color: var(--t3); }

.ai-input-send {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, var(--p), var(--pl));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 3px 12px rgba(124, 58, 237, 0.25);
}
.ai-input-send:hover:not(:disabled) {
  transform: translateY(-1px);
}
.ai-input-send:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ai-generate-bar {
  padding: 0 28px 24px;
}

.ai-generate-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  border: none;
  background: linear-gradient(135deg, var(--p), var(--pl));
  color: #fff;
  cursor: pointer;
  font-family: inherit;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.25);
  transition: all 0.2s;
}
.ai-generate-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, var(--pd), var(--pl));
  transform: translateY(-1px);
}
.ai-generate-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.ai-generate-icon {
  flex-shrink: 0;
}
</style>
