import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, InputNumber, DatePicker, Checkbox, message, Row, Col } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { dailyAPI, farmAPI } from '../services/api'
import dayjs from 'dayjs'

export default function FeedingLogPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [lofts, setLofts] = useState<any[]>([])
  const [form] = Form.useForm()

  useEffect(() => { loadData(); loadLofts() }, [page])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await dailyAPI.listFeeding({ page, page_size: 20 })
      setData(res.data.items)
      setTotal(res.data.total)
    } finally { setLoading(false) }
  }

  const loadLofts = async () => {
    try { const res = await farmAPI.listLofts(); setLofts(res.data) } catch { /* */ }
  }

  const handleCreate = async (values: any) => {
    await dailyAPI.createFeeding({ ...values, log_date: values.log_date.format('YYYY-MM-DD') })
    message.success('记录成功')
    setModalOpen(false)
    form.resetFields()
    loadData()
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>📋 饲养日志</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加记录</Button>
      </div>

      <Table dataSource={data} rowKey="id" loading={loading}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 条` }}
        columns={[
          { title: '日期', dataIndex: 'log_date', width: 100 },
          { title: '鸽舍', dataIndex: 'loft_name', width: 100 },
          { title: '饲料类型', dataIndex: 'feed_type', width: 100, render: (v: string) => v || '-' },
          { title: '用量(kg)', dataIndex: 'feed_amount_kg', width: 80, render: (v: any) => v ?? '-' },
          { title: '饮水', dataIndex: 'water_check', width: 60, render: (v: boolean) => v ? '✅' : '❌' },
          { title: '保健砂', dataIndex: 'grit_check', width: 60, render: (v: boolean) => v ? '✅' : '❌' },
          { title: '添加剂', dataIndex: 'supplements', width: 120, render: (v: string) => v || '-' },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
          { title: '记录人', dataIndex: 'logger_name', width: 80 },
        ]}
      />

      <Modal title="添加饲养记录" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="loft_id" label="鸽舍" rules={[{ required: true }]}>
            <Select placeholder="选择鸽舍">
              {lofts.map((l: any) => <Select.Option key={l.id} value={l.id}>{l.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="log_date" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="feed_type" label="饲料类型"><Input placeholder="如: 玉米混合料" /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="feed_amount_kg" label="用量(kg)"><InputNumber style={{ width: '100%' }} min={0} step={0.1} /></Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="water_check" label="饮水检查" valuePropName="checked"><Checkbox>已完成</Checkbox></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="grit_check" label="保健砂" valuePropName="checked"><Checkbox>已添加</Checkbox></Form.Item>
            </Col>
          </Row>
          <Form.Item name="supplements" label="添加剂"><Input placeholder="如: 维生素、钙粉" /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
