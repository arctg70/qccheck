import React, { useState, useEffect, useCallback } from 'react'
import { Card, Row, Col, Statistic, Table, Tag, Spin } from 'antd'
import {
  FileTextOutlined,
  ClockCircleOutlined,
  SyncOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'
import { DashboardStats } from '../types'
import * as api from '../api/records'

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  const loadStats = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.getDashboardStats()
      setStats(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  if (loading || !stats) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    )
  }

  const statusColumns = [
    { title: '月份', dataIndex: 'month', key: 'month' },
    { title: '记录数', dataIndex: 'total', key: 'total' },
  ]

  const defectColumns = [
    { title: '缺陷类型', dataIndex: 'defect_type', key: 'defect_type' },
    { title: '出现次数', dataIndex: 'count', key: 'count' },
  ]

  const recentColumns = [
    { title: '标识号', dataIndex: 'identifier', key: 'identifier', width: 130 },
    { title: '工程名称', dataIndex: 'project_name', key: 'project_name', width: 160, ellipsis: true },
    { title: '问题描述', dataIndex: 'problem_description', key: 'problem_description', width: 200, ellipsis: true },
    { title: '检查人', dataIndex: 'inspector', key: 'inspector', width: 90 },
    { title: '日期', dataIndex: 'check_date', key: 'check_date', width: 100 },
    {
      title: '完成情况',
      dataIndex: 'completion_status',
      key: 'completion_status',
      width: 90,
      render: (s: string) => {
        const colors: Record<string, string> = { '未开始': 'default', '进行中': 'processing', '已完成': 'success' }
        return <Tag color={colors[s] || 'default'}>{s}</Tag>
      },
    },
  ]

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={6}>
          <Card>
            <Statistic title="总记录数" value={stats.total} prefix={<FileTextOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="未开始" value={stats.notStarted} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#999' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="进行中" value={stats.inProgress} prefix={<SyncOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="已完成" value={stats.completed} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="月度统计">
            <Table
              columns={statusColumns}
              dataSource={stats.monthlyStats}
              rowKey="month"
              size="small"
              pagination={false}
              locale={{ emptyText: '暂无数据' }}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="缺陷类型分布（Top 10）">
            <Table
              columns={defectColumns}
              dataSource={stats.defectStats}
              rowKey="defect_type"
              size="small"
              pagination={false}
              locale={{ emptyText: '暂无缺陷记录' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="最近检查记录" style={{ marginTop: 16 }}>
        <Table
          columns={recentColumns}
          dataSource={stats.recentRecords}
          rowKey="id"
          size="small"
          pagination={false}
        />
      </Card>
    </div>
  )
}
