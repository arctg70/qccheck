import React, { useState } from 'react'
import { Layout, Menu, theme } from 'antd'
import {
  DashboardOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import Dashboard from './pages/Dashboard'
import RecordList from './pages/RecordList'

const { Header, Sider, Content } = Layout

const pages: Record<string, React.ReactNode> = {
  dashboard: <Dashboard />,
  records: <RecordList />,
}

export default function App() {
  const [current, setCurrent] = useState('dashboard')
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0">
        <div style={{ height: 32, margin: 16, color: '#fff', fontWeight: 'bold', fontSize: 16, textAlign: 'center' }}>
          QC Check
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[current]}
          items={[
            { key: 'dashboard', icon: <DashboardOutlined />, label: '统计看板' },
            { key: 'records', icon: <UnorderedListOutlined />, label: '检查记录' },
          ]}
          onClick={({ key }) => setCurrent(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, fontSize: 18, fontWeight: 500 }}>
          质量检查跟踪记录系统
        </Header>
        <Content style={{ margin: 24 }}>
          <div style={{ padding: 24, background: colorBgContainer, borderRadius: borderRadiusLG }}>
            {pages[current]}
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}
