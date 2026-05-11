import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, DatePicker, InputNumber, message, Row, Col } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { dailyAPI, pigeonAPI } from '../services/api'

export default function HealthRecordPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [pigeons, setPigeons] = useState<any[]>([])
  const [form] = Form.useForm()

  useEffect(() => { loadData(); loadPigeons() }, [page])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await dailyAPI.listHealth({ page, page_size: 20 })
      setData(res.data.items)
      setTotal(res.data.total)
    } finally { setLoading(false) }
  }

  const loadPigeons = async () => {
    try { const res = await pigeonAPI.list({ page_size: 500 }); setPigeons(res.data.items) } catch { /* */ }
  }

  const handleCreate = async (values: any) => {
    await dailyAPI.createHealth({ ...values, check_date: values.check_date.format('YYYY-MM-DD') })
    message.success('记录成功')
    setModalOpen(false)
    form.resetFields()
    loadData()
  }

  const spiritLabels: Record<string, string> = { good: '良好', fair: '一般', poor: '差' }
  const droppingLabels: Record<string, string> = { normal: '正常', loose: '稀便', abnormal: '异常' }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>💊 健康检查</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加记录</Button>
      </div>

      <Table dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 条` }}
        columns={[
          { title: '日期', dataIndex: 'check_date', width: 100 },
          { title: '鸽子ID', dataIndex: 'pigeon_id', width: 250, ellipsis: true },
          { title: '精神', dataIndex: 'spirit', width: 60, render: (v: string) => spiritLabels[v] || '-' },
          { title: '粪便', dataIndex: 'droppings', width: 60, render: (v: string) => droppingLabels[v] || '-' },
          { title: '飞行', dataIndex: 'flying', width: 60, render: (v: string) => v || '-' },
          { title: '体重(g)', dataIndex: 'weight_grams', width: 80, render: (v: any) => v ?? '-' },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
          { title: '检查人', dataIndex: 'checker_name', width: 80 },
        ]}
      />

      <Modal title="添加健康检查" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="pigeon_id" label="鸽子" rules={[{ required: true }]}>
            <Select showSearch placeholder="搜索脚环号" filterOption={(inp, opt) =>
              (opt?.children as string)?.toLowerCase().includes(inp.toLowerCase())}>
              {pigeons.map((p: any) => (
                <Select.Option key={p.id} value={p.id}>{p.ring_number} ({p.auto_id})</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="check_date" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="spirit" label="精神状态"><Select placeholder="选择" allowClear>
                {Object.entries(spiritLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
              </Select></Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="droppings" label="粪便"><Select placeholder="选择" allowClear>
                {Object.entries(droppingLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
              </Select></Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="flying" label="飞行"><Select placeholder="选择" allowClear>
                <Select.Option value="good">良好</Select.Option>
                <Select.Option value="fair">一般</Select.Option>
                <Select.Option value="poor">差</Select.Option>
              </Select></Form.Item>
            </Col>
          </Row>
          <Form.Item name="weight_grams" label="体重(g)"><InputNumber style={{ width: '100%' }} min={0} step={1} /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
