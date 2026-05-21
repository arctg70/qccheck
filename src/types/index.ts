export interface CheckRecord {
  id?: number
  identifier: string            // 标识号
  location: string              // 位置
  construction_unit: string     // 施工单位
  project_name: string          // 工程名称
  problem_description: string   // 问题描述
  inspector: string             // 检查人
  check_date: string            // 日期
  defect_type: string           // 缺陷类型
  rectification_plan: string    // 整改方案
  follow_up: string             // 跟进情况
  completion_status: string     // 完成情况
  photos: string                // 照片路径 (JSON array)
  created_at?: string
  updated_at?: string
}

export interface SearchParams {
  keyword?: string
  completion_status?: string
  inspector?: string
  dateRange?: [string, string]
  page?: number
  pageSize?: number
}

export interface PageResult {
  records: CheckRecord[]
  total: number
}

export interface DashboardStats {
  total: number
  notStarted: number
  inProgress: number
  completed: number
  defectStats: { defect_type: string; count: number }[]
  monthlyStats: { month: string; total: number }[]
  recentRecords: CheckRecord[]
}

export interface ElectronAPI {
  createRecord: (data: CheckRecord) => Promise<CheckRecord>
  updateRecord: (id: number, data: Partial<CheckRecord>) => Promise<CheckRecord | undefined>
  deleteRecord: (id: number) => Promise<boolean>
  searchRecords: (params: SearchParams) => Promise<PageResult>
  getAllInspectors: () => Promise<string[]>
  getDashboardStats: () => Promise<DashboardStats>
  exportToExcel: () => Promise<string>
  selectPhotos: () => Promise<string[]>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
