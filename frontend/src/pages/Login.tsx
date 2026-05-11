import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Form, Input, Button, Card, message, Tabs } from 'antd'
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons'
import { authAPI } from '../services/api'
import { useAuthStore } from '../store/auth'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const onLogin = async (values: any) => {
    setLoading(true)
    try {
      const res = await authAPI.login(values)
      setAuth(res.data.access_token, res.data.user)
      message.success('登录成功')
      navigate('/dashboard')
    } catch (err: any) {
      message.error(err.response?.data?.detail || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  const onRegister = async (values: any) => {
    setLoading(true)
    try {
      await authAPI.register(values)
      message.success('注册成功，请登录')
    } catch (err: any) {
      message.error(err.response?.data?.detail || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <Card className="login-card">
        <Tabs centered items={[
          {
            key: 'login',
            label: '登录',
            children: (
              <>
                <div className="login-header">
                  <h1>🕊️ 鸽子养殖管理系统</h1>
                  <p>商业鸽子养殖全链条管理平台</p>
                </div>
                <Form onFinish={onLogin} size="large">
                  <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                    <Input prefix={<UserOutlined />} placeholder="用户名" />
                  </Form.Item>
                  <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
                    <Input.Password prefix={<LockOutlined />} placeholder="密码" />
                  </Form.Item>
                  <Form.Item>
                    <Button type="primary" htmlType="submit" block loading={loading}>登录</Button>
                  </Form.Item>
                  <div style={{ textAlign: 'center' }}>
                    还没有账号？<Link to="/register">立即注册</Link>
                  </div>
                </Form>
              </>
            ),
          },
          {
            key: 'register',
            label: '注册',
            children: (
              <>
                <div className="login-header">
                  <h1>🕊️ 创建账号</h1>
                  <p>注册后默认成为饲养员</p>
                </div>
                <Form onFinish={onRegister} size="large">
                  <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                    <Input prefix={<UserOutlined />} placeholder="用户名" />
                  </Form.Item>
                  <Form.Item name="email" rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}>
                    <Input prefix={<MailOutlined />} placeholder="邮箱" />
                  </Form.Item>
                  <Form.Item name="password" rules={[{ required: true, min: 6, message: '密码至少6位' }]}>
                    <Input.Password prefix={<LockOutlined />} placeholder="密码" />
                  </Form.Item>
                  <Form.Item name="phone">
                    <Input prefix={<UserOutlined />} placeholder="手机号（选填）" />
                  </Form.Item>
                  <Form.Item>
                    <Button type="primary" htmlType="submit" block loading={loading}>注册</Button>
                  </Form.Item>
                </Form>
              </>
            ),
          },
        ]} />
      </Card>
    </div>
  )
}
