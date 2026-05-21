import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { app } from 'electron'

let db: SqlJsDatabase
let dbPath: string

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
  // 完成情况统计
  notStarted: number
  inProgress: number
  completed: number
  // 缺陷类型分布
  defectStats: { defect_type: string; count: number }[]
  // 月度统计
  monthlyStats: { month: string; total: number }[]
  // 最近记录
  recentRecords: CheckRecord[]
}

function saveDb() {
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(dbPath, buffer)
}

function queryAll(sql: string, params?: any): any[] {
  const stmt = db.prepare(sql)
  if (params) stmt.bind(params)
  const rows: any[] = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

function queryOne(sql: string, params?: any): any | undefined {
  const rows = queryAll(sql, params)
  return rows.length > 0 ? rows[0] : undefined
}

function run(sql: string, params?: any) {
  db.run(sql, params)
  saveDb()
}

function columnExists(table: string, column: string): boolean {
  const cols = queryAll(`PRAGMA table_info(${table})`) as any[]
  return cols.some((c: any) => c.name === column)
}

export async function initDatabase() {
  const SQL = await initSqlJs()
  dbPath = path.join(app.getPath('userData'), 'qccheck.db')

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // 检测旧表结构并迁移
  const hasOldTable = queryOne("SELECT name FROM sqlite_master WHERE type='table' AND name='check_records'")
  if (hasOldTable && columnExists('check_records', 'product_name')) {
    // 旧表结构，重建
    db.run('DROP TABLE IF EXISTS check_records')
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS check_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT DEFAULT '',
      location TEXT DEFAULT '',
      construction_unit TEXT DEFAULT '',
      project_name TEXT DEFAULT '',
      problem_description TEXT DEFAULT '',
      inspector TEXT DEFAULT '',
      check_date TEXT DEFAULT '',
      defect_type TEXT DEFAULT '',
      rectification_plan TEXT DEFAULT '',
      follow_up TEXT DEFAULT '',
      completion_status TEXT DEFAULT '未开始',
      photos TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)
  saveDb()
}

function generateIdentifier(): string {
  const today = new Date()
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
  const prefix = `QC-${dateStr}-`
  // 查找当天最大序号
  const last = queryOne(
    "SELECT identifier FROM check_records WHERE identifier LIKE ? ORDER BY id DESC LIMIT 1",
    [`${prefix}%`],
  ) as { identifier: string } | undefined
  let seq = 1
  if (last && last.identifier) {
    const parts = last.identifier.split('-')
    seq = parseInt(parts[parts.length - 1], 10) + 1
  }
  return `${prefix}${String(seq).padStart(4, '0')}`
}

export function createRecord(data: CheckRecord): CheckRecord {
  const identifier = generateIdentifier()
  run(
    `INSERT INTO check_records
     (identifier, location, construction_unit, project_name, problem_description,
      inspector, check_date, defect_type, rectification_plan, follow_up,
      completion_status, photos)
     VALUES
     ($identifier, $location, $construction_unit, $project_name, $problem_description,
      $inspector, $check_date, $defect_type, $rectification_plan, $follow_up,
      $completion_status, $photos)`,
    {
      $identifier: identifier,
      $location: data.location || '',
      $construction_unit: data.construction_unit || '',
      $project_name: data.project_name || '',
      $problem_description: data.problem_description || '',
      $inspector: data.inspector || '',
      $check_date: data.check_date || '',
      $defect_type: data.defect_type || '',
      $rectification_plan: data.rectification_plan || '',
      $follow_up: data.follow_up || '',
      $completion_status: data.completion_status || '未开始',
      $photos: data.photos || '[]',
    },
  )
  const row = queryOne('SELECT * FROM check_records ORDER BY id DESC LIMIT 1')
  return row as CheckRecord
}

export function getRecordById(id: number): CheckRecord | undefined {
  return queryOne('SELECT * FROM check_records WHERE id = ?', [id])
}

export function updateRecord(id: number, data: Partial<CheckRecord>): CheckRecord | undefined {
  const fields: string[] = []
  const params: any = { $id: id }

  for (const [key, value] of Object.entries(data)) {
    if (key !== 'id' && key !== 'created_at' && key !== 'updated_at') {
      fields.push(`${key} = $${key}`)
      params[`$${key}`] = value
    }
  }

  if (fields.length === 0) return getRecordById(id)

  fields.push("updated_at = datetime('now', 'localtime')")
  run(`UPDATE check_records SET ${fields.join(', ')} WHERE id = $id`, params)
  return getRecordById(id)
}

export function deleteRecord(id: number): boolean {
  const before = queryOne('SELECT COUNT(*) as cnt FROM check_records WHERE id = ?', [id])
  run('DELETE FROM check_records WHERE id = ?', [id])
  const after = queryOne('SELECT COUNT(*) as cnt FROM check_records WHERE id = ?', [id])
  return before && before.cnt > 0 && (!after || after.cnt === 0)
}

export function searchRecords(params: SearchParams): PageResult {
  const conditions: string[] = []
  const values: any[] = []

  if (params.keyword) {
    conditions.push('(identifier LIKE ? OR project_name LIKE ? OR location LIKE ? OR construction_unit LIKE ? OR problem_description LIKE ? OR inspector LIKE ?)')
    const kw = `%${params.keyword}%`
    values.push(kw, kw, kw, kw, kw, kw)
  }

  if (params.completion_status) {
    conditions.push('completion_status = ?')
    values.push(params.completion_status)
  }

  if (params.inspector) {
    conditions.push('inspector = ?')
    values.push(params.inspector)
  }

  if (params.dateRange) {
    conditions.push('check_date >= ? AND check_date <= ?')
    values.push(params.dateRange[0], params.dateRange[1])
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  const countResult = queryOne(`SELECT COUNT(*) as total FROM check_records ${where}`, values)
  const records = queryAll(
    `SELECT * FROM check_records ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...values, pageSize, offset],
  )

  return { records, total: countResult ? countResult.total : 0 }
}

export function getAllInspectors(): string[] {
  try {
    const rows = queryAll('SELECT DISTINCT inspector FROM check_records WHERE inspector != "" ORDER BY inspector')
    return rows.map((r: any) => r.inspector)
  } catch {
    return []
  }
}

export function getAllRecords(): CheckRecord[] {
  return queryAll('SELECT * FROM check_records ORDER BY created_at DESC')
}

export function getDashboardStats(): DashboardStats {
  const total = queryOne('SELECT COUNT(*) as count FROM check_records') || { count: 0 }
  const notStarted = queryOne("SELECT COUNT(*) as count FROM check_records WHERE completion_status = '未开始'") || { count: 0 }
  const inProgress = queryOne("SELECT COUNT(*) as count FROM check_records WHERE completion_status = '进行中'") || { count: 0 }
  const completed = queryOne("SELECT COUNT(*) as count FROM check_records WHERE completion_status = '已完成'") || { count: 0 }

  const defectStats = queryAll(
    `SELECT defect_type, COUNT(*) as count
     FROM check_records
     WHERE defect_type != ''
     GROUP BY defect_type
     ORDER BY count DESC
     LIMIT 10`,
  )

  const monthlyStats = queryAll(
    `SELECT strftime('%Y-%m', check_date) as month,
            COUNT(*) as total
     FROM check_records
     WHERE check_date != ''
     GROUP BY month
     ORDER BY month DESC
     LIMIT 12`,
  )

  const recentRecords = queryAll('SELECT * FROM check_records ORDER BY created_at DESC LIMIT 5')

  return {
    total: total.count,
    notStarted: notStarted.count,
    inProgress: inProgress.count,
    completed: completed.count,
    defectStats,
    monthlyStats,
    recentRecords,
  }
}
