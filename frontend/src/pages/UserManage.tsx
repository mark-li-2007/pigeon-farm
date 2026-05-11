import { useEffect, useState } from 'react'
import { Table, Button, Select, message, Tag, Space, Modal } from 'antd'
import { authAPI } from '../services/api'

export default function UserManagePage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    setLoading(true)
    try { const res = await authAPI.listUsers(); setData(res.data) } finally { setLoading(false) }
  }

  const handleRoleChange = async (id: string, role: string) => {
    await authAPI.updateUser(id, { role })
    message.success('角色已更新')
    loadData()
  }

  const handleToggleActive = async (id: string, active: boolean) => {
    await authAPI.updateUser(id, { is_active: active })
    message.success(active ? '已启用' : '已禁用')
    loadData()
  }

  const roleColors: Record<string, string> = { admin: 'red', manager: 'blue', breeder: 'green', vet: 'purple' }
  const roleLabels: Record<string, string> = { admin: '系统管理员', manager: '管理员', breeder: '饲养员', vet: '兽医' }

  return (
    <div>
      <div className="page-header"><h2>⚙️ 用户管理</h2></div>

      <Table dataSource={data} rowKey="id" loading={loading}
        columns={[
          { title: '用户名', dataIndex: 'username', width: 120 },
          { title: '邮箱', dataIndex: 'email', width: 200 },
          { title: '手机', dataIndex: 'phone', width: 130, render: (v: string) => v || '-' },
          {
            title: '角色', dataIndex: 'role', width: 200,
            render: (v: string, r: any) => (
              <Select value={v} style={{ width: 130 }} onChange={val => handleRoleChange(r.id, val)}>
                {Object.entries(roleLabels).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
              </Select>
            ),
          },
          {
            title: '状态', dataIndex: 'is_active', width: 80,
            render: (v: boolean) => <Tag color={v ? 'green' : 'red'}>{v ? '启用' : '禁用'}</Tag>,
          },
          { title: '注册时间', dataIndex: 'created_at', width: 170, render: (v: string) => new Date(v).toLocaleString('zh-CN') },
          {
            title: '操作', width: 100, render: (_: any, r: any) => (
              <Button type="link" size="small" danger={r.is_active} onClick={() => handleToggleActive(r.id, !r.is_active)}>
                {r.is_active ? '禁用' : '启用'}
              </Button>
            ),
          },
        ]}
      />
    </div>
  )
}
