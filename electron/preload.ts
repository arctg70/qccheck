import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  createRecord: (data: any) => ipcRenderer.invoke('db:createRecord', data),
  updateRecord: (id: number, data: any) => ipcRenderer.invoke('db:updateRecord', id, data),
  deleteRecord: (id: number) => ipcRenderer.invoke('db:deleteRecord', id),
  searchRecords: (params: any) => ipcRenderer.invoke('db:searchRecords', params),
  getAllInspectors: () => ipcRenderer.invoke('db:getAllInspectors'),
  getDashboardStats: () => ipcRenderer.invoke('db:getDashboardStats'),
  exportToExcel: () => ipcRenderer.invoke('db:exportToExcel'),
  selectPhotos: () => ipcRenderer.invoke('db:selectPhotos'),
})
