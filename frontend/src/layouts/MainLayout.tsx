import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Dropdown, Badge, Button, theme } from 'antd'
import {
  DashboardOutlined, HomeOutlined, HeartOutlined, ExperimentOutlined,
  FileTextOutlined, MedicineBoxOutlined, BugOutlined,
  DollarOutlined, ShoppingCartOutlined, DatabaseOutlined,
  TeamOutlined, ShopOutlined, ExportOutlined, UserOutlined,
  SettingOutlined, LogoutOutlined, BellOutlined, MenuFoldOutlined,
  MenuUnfoldOutlined, BankOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '../store/auth'
import { dashboardAPI } from '../services/api'

const { Header, Sider, Content } = Layout

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/pigeons', icon: <HeartOutlined />, label: '鸽子档案' },
  { key: '/breeding', icon: <ExperimentOutlined />, label: '配对繁殖' },
  { key: '/farm', icon: <BankOutlined />, label: '鸽舍管理' },
  { key: '/feeding', icon: <FileTextOutlined />, label: '饲养日志' },
  { key: '/health', icon: <MedicineBoxOutlined />, label: '健康检查' },
  { key: '/vaccines', icon: <BugOutlined />, label: '疫苗管理' },
  { type: 'divider' as const },
  { key: '/customers', icon: <TeamOutlined />, label: '客户管理' },
  { key: '/suppliers', icon: <ShopOutlined />, label: '供应商管理' },
  { key: '/sales', icon: <DollarOutlined />, label: '销售管理' },
  { key: '/purchases', icon: <ShoppingCartOutlined />, label: '采购管理' },
  { key: '/inventory', icon: <DatabaseOutlined />, label: '库存管理' },
  { type: 'divider' as const },
  { key: '/export', icon: <ExportOutlined />, label: '数据导出' },
  { key: '/users', icon: <SettingOutlined />, label: '用户管理' },
]

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { token: { colorBgContainer } } = theme.useToken()

  useEffect(() => {
    loadUnreadCount()
    const interval = setInterval(loadUnreadCount, 60000)
    return () => clearInterval(interval)
  }, [])

  const loadUnreadCount = async () => {
    try {
      const res = await dashboardAPI.getUnreadCount()
      setUnreadCount(res.data.count)
    } catch { /* ignore */ }
  }

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: `${user?.username} (${user?.role})`, disabled: true },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
  ]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed} theme="dark">
        <div className="logo">
          <span className="logo-icon">🕊️</span>
          {!collapsed && <span>鸽子养殖系统</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 48, height: 48 }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Badge count={unreadCount} size="small">
              <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} onClick={() => navigate('/dashboard')} />
            </Badge>
            <Dropdown menu={{ items: userMenuItems, onClick: ({ key }) => { if (key === 'logout') handleLogout() } }}>
              <Button type="text" icon={<UserOutlined />}>{user?.username}</Button>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 16, padding: 24, background: colorBgContainer, borderRadius: 8, minHeight: 280, overflow: 'auto' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
