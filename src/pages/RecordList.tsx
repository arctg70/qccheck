import React, { useState, useEffect, useCallback } from 'react'
import { Table, Button, Input, Select, DatePicker, Space, Tag, Popconfirm, message, Card, Image, Tooltip } from 'antd'
import { PlusOutlined, SearchOutlined, DeleteOutlined, EditOutlined, ExportOutlined, EyeOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { CheckRecord, SearchParams } from '../types'
import * as api from '../api/records'
import RecordForm from './RecordForm'

const { RangePicker } = DatePicker

const statusColors: Record<string, string> = {
  '未开始': 'default',
  '进行中': 'processing',
  '已完成': 'success',
}

function parsePhotos(photos: string): string[] {
  try {
    return JSON.parse(photos || '[]')
  } catch {
    return []
  }
}

export default function RecordList() {
  const [records, setRecords] = useState<CheckRecord[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [inspectors, setInspectors] = useState<string[]>([])
  const [selectedInspector, setSelectedInspector] = useState<string>('')
  const [dateRange, setDateRange] = useState<[string, string] | undefined>()
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [formVisible, setFormVisible] = useState(false)
  const [editingRecord, setEditingRecord] = useState<CheckRecord | undefined>()

  const loadRecords = useCallback(async () => {
    setLoading(true)
    try {
      const params: SearchParams = { page, pageSize }
      if (keyword) params.keyword = keyword
      if (statusFilter) params.completion_status = statusFilter
      if (selectedInspector) params.inspector = selectedInspector
      if (dateRange) params.dateRange = dateRange
      const result = await api.searchRecords(params)
      setRecords(result.records)
      setTotal(result.total)
    } finally {
      setLoading(false)
    }
  }, [keyword, statusFilter, selectedInspector, dateRange, page, pageSize])

  const loadInspectors = useCallback(async () => {
    const list = await api.getAllInspectors()
    setInspectors(list)
  }, [])

  useEffect(() => {
    loadRecords()
  }, [loadRecords])

  const handleSearch = () => {
    setPage(1)
    loadRecords()
    loadInspectors()
  }

  const handleAdd = () => {
    setEditingRecord(undefined)
    setFormVisible(true)
  }

  const handleEdit = (record: CheckRecord) => {
    setEditingRecord(record)
    setFormVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await api.deleteRecord(id)
      message.success('删除成功')
      loadRecords()
      loadInspectors()
    } catch (err: any) {
      message.error('删除失败: ' + err.message)
    }
  }

  const handleExport = async () => {
    const result = await api.exportToExcel()
    message.success(result)
  }

  const handleFormSuccess = () => {
    setFormVisible(false)
    setEditingRecord(undefined)
    loadRecords()
    loadInspectors()
  }

  const columns: ColumnsType<CheckRecord> = [
    {
      title: '标识号',
      dataIndex: 'identifier',
      key: 'identifier',
      width: 130,
    },
    {
      title: '工程名称',
      dataIndex: 'project_name',
      key: 'project_name',
      width: 160,
      ellipsis: true,
    },
    {
      title: '位置',
      dataIndex: 'location',
      key: 'location',
      width: 140,
      ellipsis: true,
    },
    {
      title: '施工单位',
      dataIndex: 'construction_unit',
      key: 'construction_unit',
      width: 140,
      ellipsis: true,
    },
    {
      title: '问题描述',
      dataIndex: 'problem_description',
      key: 'problem_description',
      width: 200,
      ellipsis: true,
    },
    {
      title: '检查人',
      dataIndex: 'inspector',
      key: 'inspector',
      width: 90,
    },
    {
      title: '日期',
      dataIndex: 'check_date',
      key: 'check_date',
      width: 100,
    },
    {
      title: '缺陷类型',
      dataIndex: 'defect_type',
      key: 'defect_type',
      width: 100,
      ellipsis: true,
    },
    {
      title: '完成情况',
      dataIndex: 'completion_status',
      key: 'completion_status',
      width: 90,
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>{status}</Tag>
      ),
    },
    {
      title: '照片',
      key: 'photos',
      width: 90,
      render: (_, record) => {
        const photos = parsePhotos(record.photos)
        if (photos.length === 0) return <span style={{ color: '#999' }}>无</span>
        return (
          <Image.PreviewGroup>
            <Space size={4}>
              {photos.slice(0, 3).map((src, i) => (
                <Image
                  key={i}
                  src={`file://${src}`}
                  width={36}
                  height={36}
                  style={{ objectFit: 'cover', borderRadius: 4, cursor: 'pointer' }}
                  preview={{ src: `file://${src}` }}
                />
              ))}
              {photos.length > 3 && (
                <Tooltip title={`共 ${photos.length} 张`}>
                  <span style={{ fontSize: 12, color: '#999' }}>+{photos.length - 3}</span>
                </Tooltip>
              )}
            </Space>
          </Image.PreviewGroup>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除这条记录？" onConfirm={() => handleDelete(record.id!)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="搜索标识号/工程名称/位置..."
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{ width: 240 }}
            onPressEnter={handleSearch}
          />
          <Select
            placeholder="完成情况"
            value={statusFilter || undefined}
            onChange={(v) => setStatusFilter(v || '')}
            allowClear
            style={{ width: 120 }}
            options={[
              { value: '未开始', label: '未开始' },
              { value: '进行中', label: '进行中' },
              { value: '已完成', label: '已完成' },
            ]}
          />
          <Select
            placeholder="检查人"
            value={selectedInspector || undefined}
            onChange={(v) => setSelectedInspector(v || '')}
            allowClear
            style={{ width: 120 }}
            options={inspectors.map((i) => ({ value: i, label: i }))}
          />
          <RangePicker
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setDateRange([dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')])
              } else {
                setDateRange(undefined)
              }
            }}
          />
          <Button type="primary" onClick={handleSearch}>
            搜索
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增记录
          </Button>
          <Button icon={<ExportOutlined />} onClick={handleExport}>
            导出 Excel
          </Button>
        </Space>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1500 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showTotal: (t) => `共 ${t} 条记录`,
            onChange: (p) => setPage(p),
          }}
          locale={{ emptyText: '暂无数据，点击上方"新增记录"添加' }}
        />
      </Card>

      <RecordForm
        visible={formVisible}
        record={editingRecord}
        onCancel={() => {
          setFormVisible(false)
          setEditingRecord(undefined)
        }}
        onSuccess={handleFormSuccess}
      />
    </div>
  )
}
