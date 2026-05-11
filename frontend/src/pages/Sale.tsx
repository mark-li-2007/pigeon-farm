import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, DatePicker, InputNumber, message, Row, Col, Tag, Space } from 'antd'
import { PlusOutlined, DollarOutlined } from '@ant-design/icons'
import { businessAPI, pigeonAPI } from '../services/api'
import dayjs from 'dayjs'

export default function SalePage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [customers, setCustomers] = useState<any[]>([])
  const [pigeons, setPigeons] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [form] = Form.useForm()

  useEffect(() => { loadData(); loadRefs() }, [page])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await businessAPI.listSales({ page, page_size: 20 })
      setData(res.data.items)
      setTotal(res.data.total)
    } finally { setLoading(false) }
  }

  const loadRefs = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        businessAPI.listCustomers(),
        pigeonAPI.list({ page_size: 500, status: 'active' }),
      ])
      setCustomers(cRes.data)
      setPigeons(pRes.data.items)
    } catch { /* */ }
  }

  const addItem = () => { setItems([...items, { item_name: '', quantity: 1, unit_price: 0, pigeon_id: null }]) }

  const handleCreate = async (values: any) => {
    const totalAmt = items.reduce((sum, i) => sum + (i.quantity || 1) * (i.unit_price || 0), 0)
    await businessAPI.createSale({
      sale_type: values.sale_type,
      customer_id: values.customer_id,
      sale_date: values.sale_date.format('YYYY-MM-DD'),
      payment_status: values.payment_status,
      total_amount: totalAmt,
      notes: values.notes,
      items,
    })
    message.success('销售单创建成功')
    setModalOpen(false)
    form.resetFields()
    setItems([])
    loadData()
  }

  const handlePayment = async (id: string, status: string) => {
    await businessAPI.updatePayment(id, status)
    message.success('状态已更新')
    loadData()
  }

  const paymentColors: Record<string, string> = { paid: 'green', partial_paid: 'orange', unpaid: 'red' }
  const paymentLabels: Record<string, string> = { paid: '已付', partial_paid: '部分付', unpaid: '未付' }
  const saleTypeLabels: Record<string, string> = { pigeon: '鸽子', egg: '鸽蛋', meat: '肉鸽' }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>💰 销售管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建销售单</Button>
      </div>

      <Table dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 单` }}
        columns={[
          { title: '日期', dataIndex: 'sale_date', width: 100 },
          { title: '客户', dataIndex: 'customer_name', width: 120 },
          { title: '类型', dataIndex: 'sale_type', width: 60, render: (v: string) => saleTypeLabels[v] },
          { title: '金额', dataIndex: 'total_amount', width: 100, render: (v: number) => `¥${v.toFixed(2)}` },
          {
            title: '付款状态', dataIndex: 'payment_status', width: 90,
            render: (v: string) => <Tag color={paymentColors[v]}>{paymentLabels[v]}</Tag>,
          },
          {
            title: '明细', dataIndex: 'items', width: 200,
            render: (items: any[]) => items?.map(i => `${i.item_name} x${i.quantity}`).join(', '),
          },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
          {
            title: '操作', width: 150, render: (_: any, r: any) => (
              <Space>
                {r.payment_status !== 'paid' && (
                  <Button size="small" type="link" onClick={() => handlePayment(r.id, 'paid')}>标记已付</Button>
                )}
                {r.payment_status === 'unpaid' && (
                  <Button size="small" type="link" onClick={() => handlePayment(r.id, 'partial_paid')}>部分付</Button>
                )}
              </Space>
            ),
          },
        ]}
      />

      <Modal title="新建销售单" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={700}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="sale_type" label="类型" initialValue="pigeon">
                <Select>
                  {Object.entries(saleTypeLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="customer_id" label="客户" rules={[{ required: true }]}>
                <Select showSearch placeholder="选择客户" filterOption={(inp, opt) =>
                  (opt?.children as string)?.toLowerCase().includes(inp.toLowerCase())}>
                  {customers.map((c: any) => <Select.Option key={c.id} value={c.id}>{c.name}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="payment_status" label="付款状态" initialValue="unpaid">
                <Select>
                  <Select.Option value="paid">已付</Select.Option>
                  <Select.Option value="partial_paid">部分付</Select.Option>
                  <Select.Option value="unpaid">未付</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="sale_date" label="销售日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>
            销售明细 <Button type="link" size="small" onClick={addItem}>+ 添加行</Button>
          </div>
          {items.map((item, idx) => (
            <Row key={idx} gutter={8} style={{ marginBottom: 8 }}>
              <Col span={8}>
                <Select placeholder="鸽子（可选）" allowClear style={{ width: '100%' }}
                  onChange={v => { items[idx].pigeon_id = v; setItems([...items]) }}>
                  {pigeons.map((p: any) => <Select.Option key={p.id} value={p.id}>{p.ring_number}</Select.Option>)}
                </Select>
              </Col>
              <Col span={6}>
                <Input placeholder="品名" value={item.item_name}
                  onChange={e => { items[idx].item_name = e.target.value; setItems([...items]) }} />
              </Col>
              <Col span={4}>
                <InputNumber placeholder="数量" min={1} value={item.quantity} style={{ width: '100%' }}
                  onChange={v => { items[idx].quantity = v || 1; setItems([...items]) }} />
              </Col>
              <Col span={4}>
                <InputNumber placeholder="单价" min={0} step={0.01} value={item.unit_price} style={{ width: '100%' }}
                  onChange={v => { items[idx].unit_price = v || 0; setItems([...items]) }} />
              </Col>
              <Col span={2}>
                <Button danger size="small" onClick={() => { setItems(items.filter((_, i) => i !== idx)) }}>X</Button>
              </Col>
            </Row>
          ))}

          <div style={{ textAlign: 'right', marginBottom: 16, fontSize: 16, fontWeight: 'bold' }}>
            合计: ¥{items.reduce((sum, i) => sum + (i.quantity || 1) * (i.unit_price || 0), 0).toFixed(2)}
          </div>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">创建销售单</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
