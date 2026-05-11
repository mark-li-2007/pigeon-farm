import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, List, Tag, Button, Space } from 'antd'
import {
  HeartOutlined, ExperimentOutlined, BankOutlined,
  WarningOutlined, BellOutlined, CheckOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { dashboardAPI } from '../services/api'

export default function DashboardPage() {
  const [stats, setStats] = useState<any>({})
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [statsRes, notifRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getNotifications({ unread_only: true, page_size: 10 }),
      ])
      setStats(statsRes.data)
      setNotifications(notifRes.data.items || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const markRead = async (id: string) => {
    await dashboardAPI.markRead(id)
    loadData()
  }

  const statCards = [
    { title: '鸽子总数', value: stats.total_pigeons || 0, icon: <HeartOutlined />, color: '#2c7a4d' },
    { title: '活跃鸽子', value: stats.active_pigeons || 0, icon: <HeartOutlined />, color: '#52c41a' },
    { title: '育种配对', value: stats.breeding_pairs || 0, icon: <ExperimentOutlined />, color: '#fa8c16' },
    { title: '鸽舍数量', value: stats.total_lofts || 0, icon: <BankOutlined />, color: '#1890ff' },
    { title: '总笼位数', value: stats.total_cages || 0, icon: <BankOutlined />, color: '#722ed1' },
    { title: '已占用笼位', value: stats.occupied_cages || 0, icon: <BankOutlined />, color: '#eb2f96' },
  ]

  const alertCards = [
    { title: '疫苗到期提醒', value: stats.vaccine_due_count || 0, icon: <WarningOutlined />, color: '#ff4d4f', path: '/vaccines' },
    { title: '库存不足', value: stats.low_stock_count || 0, icon: <WarningOutlined />, color: '#faad14', path: '/inventory' },
  ]

  return (
    <div>
      <div className="page-header">
        <h2>📊 仪表盘</h2>
      </div>

      <Row gutter={[16, 16]} className="dashboard-stats">
        {statCards.map((s, i) => (
          <Col xs={12} sm={8} md={4} key={i}>
            <Card loading={loading}>
              <Statistic title={s.title} value={s.value} prefix={s.icon} valueStyle={{ color: s.color }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {alertCards.map((a, i) => (
          <Col xs={12} sm={6} key={i}>
            <Card loading={loading} hoverable onClick={() => navigate(a.path)}>
              <Statistic title={a.title} value={a.value} prefix={a.icon} valueStyle={{ color: a.color }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card title="🔔 未读通知" style={{ marginTop: 24 }} extra={
        <Button size="small" icon={<CheckOutlined />} onClick={async () => {
          await dashboardAPI.markAllRead()
          loadData()
        }}>全部已读</Button>
      }>
        <List
          loading={loading}
          dataSource={notifications.slice(0, 10)}
          locale={{ emptyText: '暂无通知' }}
          renderItem={(item: any) => (
            <List.Item actions={[
              <Button type="link" size="small" onClick={() => markRead(item.id)}>标记已读</Button>
            ]}>
              <List.Item.Meta
                avatar={<BellOutlined style={{ color: '#fa8c16' }} />}
                title={item.title}
                description={item.content}
              />
              <Tag>{new Date(item.created_at).toLocaleString('zh-CN')}</Tag>
            </List.Item>
          )}
        />
      </Card>
    </div>
  )
}
