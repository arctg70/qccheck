import { CheckRecord, SearchParams, PageResult, DashboardStats } from '../types'

export function createRecord(data: CheckRecord): Promise<CheckRecord> {
  return window.electronAPI.createRecord(data)
}

export function updateRecord(id: number, data: Partial<CheckRecord>): Promise<CheckRecord | undefined> {
  return window.electronAPI.updateRecord(id, data)
}

export function deleteRecord(id: number): Promise<boolean> {
  return window.electronAPI.deleteRecord(id)
}

export function searchRecords(params: SearchParams): Promise<PageResult> {
  return window.electronAPI.searchRecords(params)
}

export function getAllInspectors(): Promise<string[]> {
  return window.electronAPI.getAllInspectors()
}

export function getDashboardStats(): Promise<DashboardStats> {
  return window.electronAPI.getDashboardStats()
}

export function exportToExcel(): Promise<string> {
  return window.electronAPI.exportToExcel()
}

export function selectPhotos(): Promise<string[]> {
  return window.electronAPI.selectPhotos()
}
