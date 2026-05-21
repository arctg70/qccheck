import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import XLSX from 'xlsx'
import { initDatabase, createRecord, updateRecord, deleteRecord, searchRecords, getAllInspectors, getDashboardStats, getAllRecords } from './database'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 850,
    minWidth: 1000,
    minHeight: 650,
    title: '质量检查跟踪记录',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

async function handleExportToExcel() {
  const records = getAllRecords()
  if (records.length === 0) {
    return '暂无数据可导出'
  }

  const { filePath } = await dialog.showSaveDialog(mainWindow!, {
    title: '导出 Excel',
    defaultPath: `质量检查记录_${new Date().toISOString().slice(0, 10)}.xlsx`,
    filters: [{ name: 'Excel 文件', extensions: ['xlsx'] }],
  })
  if (!filePath) return '已取消'

  const statusMap: Record<string, string> = {
    '未开始': '未开始',
    '进行中': '进行中',
    '已完成': '已完成',
  }

  const data = records.map((r, i) => ({
    '序号': i + 1,
    '标识号': r.identifier,
    '位置': r.location,
    '施工单位': r.construction_unit,
    '工程名称': r.project_name,
    '问题描述': r.problem_description,
    '检查人': r.inspector,
    '日期': r.check_date,
    '缺陷类型': r.defect_type,
    '整改方案': r.rectification_plan,
    '跟进情况': r.follow_up,
    '完成情况': statusMap[r.completion_status] || r.completion_status,
  }))

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(data)

  // 设置列宽
  ws['!cols'] = [
    { wch: 6 },   // 序号
    { wch: 16 },  // 标识号
    { wch: 20 },  // 位置
    { wch: 20 },  // 施工单位
    { wch: 24 },  // 工程名称
    { wch: 40 },  // 问题描述
    { wch: 10 },  // 检查人
    { wch: 12 },  // 日期
    { wch: 14 },  // 缺陷类型
    { wch: 30 },  // 整改方案
    { wch: 30 },  // 跟进情况
    { wch: 10 },  // 完成情况
  ]

  XLSX.utils.book_append_sheet(wb, ws, '检查记录')
  XLSX.writeFile(wb, filePath)
  return `导出成功: ${filePath}`
}

function handleSelectPhotos() {
  const result = dialog.showOpenDialogSync(mainWindow!, {
    title: '选择照片',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: '图片文件', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] },
    ],
  })
  if (!result) return []

  // 复制到应用数据目录
  const photoDir = path.join(app.getPath('userData'), 'photos')
  if (!fs.existsSync(photoDir)) {
    fs.mkdirSync(photoDir, { recursive: true })
  }

  const savedPaths: string[] = []
  for (const src of result) {
    const ext = path.extname(src)
    const filename = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`
    const dest = path.join(photoDir, filename)
    fs.copyFileSync(src, dest)
    savedPaths.push(dest)
  }
  return savedPaths
}

function setupIPC() {
  ipcMain.handle('db:createRecord', (_event, data) => {
    return createRecord(data)
  })
  ipcMain.handle('db:updateRecord', (_event, id, data) => {
    return updateRecord(id, data)
  })
  ipcMain.handle('db:deleteRecord', (_event, id) => {
    return deleteRecord(id)
  })
  ipcMain.handle('db:searchRecords', (_event, params) => {
    return searchRecords(params)
  })
  ipcMain.handle('db:getAllInspectors', () => {
    return getAllInspectors()
  })
  ipcMain.handle('db:getDashboardStats', () => {
    return getDashboardStats()
  })
  ipcMain.handle('db:exportToExcel', handleExportToExcel)
  ipcMain.handle('db:selectPhotos', handleSelectPhotos)
}

app.whenReady().then(async () => {
  await initDatabase()
  setupIPC()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
