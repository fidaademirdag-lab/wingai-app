import request from './request'

export interface ProjectSummary {
  project_id: string
  title: string
  topic: string
  shot_count: number
  total_duration: number
  created_at: string | null
  thumbnail_url: string
  generation_stage: string
  keyframes_ready: number
  videos_ready: number
}

export interface ProjectDetail {
  project_id: string
  title: string
  topic: string
  shots: Array<{
    shot_id: number
    narration: string
    visual_description: string
    duration: number
    shot_type?: string
  }>
  total_duration: number
  metadata?: Record<string, unknown>
}

export function listProjects() {
  return request.get<ProjectSummary[]>('/projects/')
}

export function getProjectDetail(projectId: string) {
  return request.get<ProjectDetail>(`/projects/${projectId}`)
}

export function getProjectScript(projectId: string) {
  return request.get<{ project_id: string; shots: Array<{ shot_id: number; narration: string; visual_description: string; duration: number; shot_type?: string }> }>(
    `/projects/${projectId}/script`
  )
}
