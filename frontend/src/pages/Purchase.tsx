import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, DatePicker, InputNumber, message, Row, Col, Tag, Space } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { businessAPI } from '../services/api'

export default function PurchasePage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [form] = Form.useForm()

  useEffect(() => { loadData(); loadSuppliers() }, [page])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await businessAPI.listPurchases({ page, page_size: 20 })
      setData(res.data.items)
      setTotal(res.data.total)
    } finally { setLoading(false) }
  }

  const loadSuppliers = async () => {
    try { const res = await businessAPI.listSuppliers(); setSuppliers(res.data) } catch { /* */ }
  }

  const handleCreate = async (values: any) => {
    const totalAmt = items.reduce((sum, i) => sum + (i.quantity || 1) * (i.unit_price || 0), 0)
    await businessAPI.createPurchase({
      purchase_type: values.purchase_type,
      supplier_id: values.supplier_id,
      purchase_date: values.purchase_date.format('YYYY-MM-DD'),
      payment_status: values.payment_status,
      total_amount: totalAmt,
      notes: values.notes,
      items,
    })
    message.success('采购单创建成功')
    setModalOpen(false)
    form.resetFields()
    setItems([])
    loadData()
  }

  const typeLabels: Record<string, string> = { feed: '饲料', medicine: '药品', pigeon: '种鸽', supplies: '用品' }
  const paymentColors: Record<string, string> = { paid: 'green', partial_paid: 'orange', unpaid: 'red' }
  const paymentLabels: Record<string, string> = { paid: '已付', partial_paid: '部分付', unpaid: '未付' }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>🛒 采购管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建采购单</Button>
      </div>

      <Table dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 单` }}
        columns={[
          { title: '日期', dataIndex: 'purchase_date', width: 100 },
          { title: '供应商', dataIndex: 'supplier_name', width: 120 },
          { title: '类型', dataIndex: 'purchase_type', width: 60, render: (v: string) => <Tag>{typeLabels[v]}</Tag> },
          { title: '金额', dataIndex: 'total_amount', width: 100, render: (v: number) => `¥${v.toFixed(2)}` },
          {
            title: '付款', dataIndex: 'payment_status', width: 80,
            render: (v: string) => <Tag color={paymentColors[v]}>{paymentLabels[v]}</Tag>,
          },
          {
            title: '明细', dataIndex: 'items', width: 200,
            render: (items: any[]) => items?.map(i => `${i.item_name} ${i.quantity}${i.unit} ¥${i.unit_price}`).join(', '),
          },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
        ]}
      />

      <Modal title="新建采购单" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={700}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="purchase_type" label="类型" initialValue="feed">
                <Select>
                  {Object.entries(typeLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="supplier_id" label="供应商" rules={[{ required: true }]}>
                <Select showSearch placeholder="选择供应商" filterOption={(inp, opt) =>
                  (opt?.children as string)?.toLowerCase().includes(inp.toLowerCase())}>
                  {suppliers.map((s: any) => <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="payment_status" label="付款状态" initialValue="unpaid">
                <Select>
                  <Select.Option value="paid">已付</Select.Option>
                  <Select.Option value="unpaid">未付</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="purchase_date" label="采购日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>
            采购明细 <Button type="link" size="small" onClick={() => setItems([...items, { item_name: '', quantity: 1, unit: 'kg', unit_price: 0 }])}>+ 添加行</Button>
          </div>
          {items.map((item, idx) => (
            <Row key={idx} gutter={8} style={{ marginBottom: 8 }}>
              <Col span={8}>
                <Input placeholder="品名" value={item.item_name}
                  onChange={e => { items[idx].item_name = e.target.value; setItems([...items]) }} />
              </Col>
              <Col span={4}>
                <InputNumber placeholder="数量" min={0} value={item.quantity} style={{ width: '100%' }}
                  onChange={v => { items[idx].quantity = v || 0; setItems([...items]) }} />
              </Col>
              <Col span={3}>
                <Select value={item.unit} style={{ width: '100%' }} onChange={v => { items[idx].unit = v; setItems([...items]) }}>
                  <Select.Option value="kg">kg</Select.Option>
                  <Select.Option value="g">g</Select.Option>
                  <Select.Option value="袋">袋</Select.Option>
                  <Select.Option value="瓶">瓶</Select.Option>
                  <Select.Option value="只">只</Select.Option>
                </Select>
              </Col>
              <Col span={4}>
                <InputNumber placeholder="单价" min={0} step={0.01} value={item.unit_price} style={{ width: '100%' }}
                  onChange={v => { items[idx].unit_price = v || 0; setItems([...items]) }} />
              </Col>
              <Col span={5}>
                <Button danger size="small" onClick={() => setItems(items.filter((_, i) => i !== idx))}>删除</Button>
              </Col>
            </Row>
          ))}
          <div style={{ textAlign: 'right', marginBottom: 16, fontSize: 16, fontWeight: 'bold' }}>
            合计: ¥{items.reduce((sum, i) => sum + (i.quantity || 1) * (i.unit_price || 0), 0).toFixed(2)}
          </div>

          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">创建采购单</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
