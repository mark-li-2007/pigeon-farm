import { useEffect, useState } from 'react'
import { Table, Button, Space, Input, Select, Tag, Modal, Form, message, Row, Col, Upload } from 'antd'
import { PlusOutlined, SearchOutlined, ExportOutlined, UploadOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { pigeonAPI, exportAPI } from '../services/api'

export default function PigeonListPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<any>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [breeds, setBreeds] = useState<any[]>([])
  const [form] = Form.useForm()
  const navigate = useNavigate()

  useEffect(() => { loadBreeds() }, [])
  useEffect(() => { loadData() }, [page, filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await pigeonAPI.list({ page, page_size: 20, ...filters, search })
      setData(res.data.items)
      setTotal(res.data.total)
    } finally { setLoading(false) }
  }

  const loadBreeds = async () => {
    try {
      const res = await pigeonAPI.listBreeds()
      setBreeds(res.data)
    } catch { /* */ }
  }

  const handleCreate = async (values: any) => {
    try {
      await pigeonAPI.create(values)
      message.success('添加成功')
      setModalOpen(false)
      form.resetFields()
      loadData()
    } catch (err: any) {
      message.error(err.response?.data?.detail || '添加失败')
    }
  }

  const handleExport = async () => {
    try {
      const res = await exportAPI.pigeons()
      const blob = new Blob([res.data])
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = '鸽子档案.xlsx'; a.click()
      URL.revokeObjectURL(url)
    } catch { message.error('导出失败') }
  }

  const statusColors: Record<string, string> = {
    active: 'green', breeding: 'orange', treatment: 'red', culled: 'default', sold: 'blue',
  }
  const statusLabels: Record<string, string> = {
    active: '正常', breeding: '育种中', treatment: '治疗中', culled: '已淘汰', sold: '已售出',
  }
  const genderLabels: Record<string, string> = { male: '公', female: '母', unknown: '未知' }

  const columns = [
    { title: '系统编号', dataIndex: 'auto_id', key: 'auto_id', width: 120 },
    { title: '脚环号', dataIndex: 'ring_number', key: 'ring_number', width: 140 },
    { title: '品种', dataIndex: 'breed_name', key: 'breed_name', width: 100 },
    {
      title: '性别', dataIndex: 'gender', key: 'gender', width: 60,
      render: (v: string) => genderLabels[v] || v,
    },
    { title: '羽色', dataIndex: 'color', key: 'color', width: 80 },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 90,
      render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v]}</Tag>,
    },
    { title: '位置', dataIndex: 'loft_name', key: 'location', width: 150, render: (_: any, r: any) => r.farm_name ? `${r.farm_name} / ${r.loft_name} / ${r.cage_number || '-'}` : '-' },
    {
      title: '操作', key: 'actions', width: 120,
      render: (_: any, r: any) => (
        <Space>
          <Button type="link" size="small" onClick={() => navigate(`/pigeons/${r.id}`)}>详情</Button>
          <Button type="link" size="small" danger onClick={async () => {
            Modal.confirm({ title: '确认删除?', content: `将删除鸽子 ${r.ring_number}`, onOk: async () => {
              await pigeonAPI.delete(r.id); message.success('已删除'); loadData()
            }})
          }}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>🕊️ 鸽子档案</h2>
        <Space>
          <Button icon={<ExportOutlined />} onClick={handleExport}>导出Excel</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加鸽子</Button>
        </Space>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Input prefix={<SearchOutlined />} placeholder="搜索脚环号/编号" allowClear
            onChange={e => setSearch(e.target.value)} onPressEnter={loadData} />
        </Col>
        <Col span={4}>
          <Select placeholder="品种" allowClear style={{ width: '100%' }}
            onChange={v => { setFilters({ ...filters, breed_id: v }); setPage(1) }}>
            {breeds.map((b: any) => <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>)}
          </Select>
        </Col>
        <Col span={4}>
          <Select placeholder="状态" allowClear style={{ width: '100%' }}
            onChange={v => { setFilters({ ...filters, status: v }); setPage(1) }}>
            {Object.entries(statusLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
          </Select>
        </Col>
        <Col span={4}>
          <Select placeholder="性别" allowClear style={{ width: '100%' }}
            onChange={v => { setFilters({ ...filters, gender: v }); setPage(1) }}>
            <Select.Option value="male">公</Select.Option>
            <Select.Option value="female">母</Select.Option>
          </Select>
        </Col>
      </Row>

      <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 只鸽子` }}
        scroll={{ x: 1000 }} />

      <Modal title="添加鸽子" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={600}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="ring_number" label="脚环号" rules={[{ required: true }]}>
                <Input placeholder="唯一标识" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="breed_id" label="品种">
                <Select placeholder="选择品种" allowClear>
                  {breeds.map((b: any) => <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="gender" label="性别" initialValue="unknown">
                <Select>
                  <Select.Option value="male">公</Select.Option>
                  <Select.Option value="female">母</Select.Option>
                  <Select.Option value="unknown">未知</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="color" label="羽色"><Input placeholder="如: 灰" /></Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="birth_date" label="出生日期"><Input type="date" /></Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="source" label="来源" initialValue="self_raised">
                <Select>
                  <Select.Option value="self_raised">自繁</Select.Option>
                  <Select.Option value="purchased">购入</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态" initialValue="active">
                <Select>
                  {Object.entries(statusLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
