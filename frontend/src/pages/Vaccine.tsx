import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, DatePicker, message, Row, Col, Tag } from 'antd'
import { PlusOutlined, WarningOutlined } from '@ant-design/icons'
import { dailyAPI, pigeonAPI, farmAPI } from '../services/api'
import dayjs from 'dayjs'

export default function VaccinePage() {
  const [data, setData] = useState<any[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [pigeons, setPigeons] = useState<any[]>([])
  const [lofts, setLofts] = useState<any[]>([])
  const [upcoming, setUpcoming] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => { loadData(); loadRefs() }, [upcoming])

  const loadData = async () => {
    const res = await dailyAPI.listVaccines({ upcoming })
    setData(res.data)
  }

  const loadRefs = async () => {
    try {
      const [pRes, lRes] = await Promise.all([
        pigeonAPI.list({ page_size: 500 }),
        farmAPI.listLofts(),
      ])
      setPigeons(pRes.data.items)
      setLofts(lRes.data)
    } catch { /* */ }
  }

  const handleCreate = async (values: any) => {
    await dailyAPI.createVaccine({
      ...values,
      vaccinated_date: values.vaccinated_date.format('YYYY-MM-DD'),
      next_due_date: values.next_due_date ? values.next_due_date.format('YYYY-MM-DD') : undefined,
    })
    message.success('记录成功')
    setModalOpen(false)
    form.resetFields()
    loadData()
  }

  const isDueSoon = (dateStr: string) => {
    if (!dateStr) return false
    const due = dayjs(dateStr)
    const today = dayjs()
    return due.diff(today, 'day') <= 7 && due.diff(today, 'day') >= 0
  }

  const isOverdue = (dateStr: string) => {
    if (!dateStr) return false
    return dayjs(dateStr).isBefore(dayjs(), 'day')
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>💉 疫苗管理</h2>
        <div>
          <Button type={upcoming ? 'primary' : 'default'} onClick={() => setUpcoming(!upcoming)} style={{ marginRight: 8 }}
            icon={<WarningOutlined />}>{upcoming ? '显示全部' : '到期提醒'}</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>记录接种</Button>
        </div>
      </div>

      <Table dataSource={data} rowKey="id"
        columns={[
          { title: '鸽子', dataIndex: 'pigeon_id', width: 250, ellipsis: true, render: (v: string) => v || '整群' },
          { title: '鸽舍', dataIndex: 'loft_id', width: 250, ellipsis: true, render: (v: string) => v || '-' },
          { title: '疫苗名称', dataIndex: 'vaccine_name', width: 120 },
          { title: '接种日期', dataIndex: 'vaccinated_date', width: 110 },
          {
            title: '下次到期', dataIndex: 'next_due_date', width: 130,
            render: (v: string) => {
              if (!v) return '-'
              const isDue = isDueSoon(v)
              const isOver = isOverdue(v)
              return (
                <Tag color={isOver ? 'red' : isDue ? 'orange' : 'green'}>
                  {isOver ? '⚠️ 已过期' : isDue ? '⏰ 即将到期' : v}
                </Tag>
              )
            },
          },
          { title: '批号', dataIndex: 'batch_number', width: 100, render: (v: string) => v || '-' },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
        ]}
      />

      <Modal title="记录免疫" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="vaccine_name" label="疫苗名称" rules={[{ required: true }]}>
            <Input placeholder="如: 新城疫疫苗" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="pigeon_id" label="鸽子（可选，空为整群免疫）">
                <Select showSearch allowClear placeholder="搜索鸽子" filterOption={(inp, opt) =>
                  (opt?.children as string)?.toLowerCase().includes(inp.toLowerCase())}>
                  {pigeons.map((p: any) => (
                    <Select.Option key={p.id} value={p.id}>{p.ring_number}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="loft_id" label="鸽舍（群体免疫用）">
                <Select allowClear placeholder="选择鸽舍">
                  {lofts.map((l: any) => <Select.Option key={l.id} value={l.id}>{l.name}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="vaccinated_date" label="接种日期" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="next_due_date" label="下次到期日">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="batch_number" label="批号"><Input /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
