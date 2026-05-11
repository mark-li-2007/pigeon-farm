import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { businessAPI } from '../services/api'

export default function SupplierPage() {
  const [data, setData] = useState<any[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => { loadData() }, [])

  const loadData = async () => { const res = await businessAPI.listSuppliers(); setData(res.data) }

  const handleCreate = async (values: any) => {
    await businessAPI.createSupplier(values)
    message.success('供应商添加成功')
    setModalOpen(false)
    form.resetFields()
    loadData()
  }

  const typeLabels: Record<string, string> = { feed: '饲料', medicine: '药品', pigeon: '种鸽' }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>🏪 供应商管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加供应商</Button>
      </div>

      <Table dataSource={data} rowKey="id"
        columns={[
          { title: '名称', dataIndex: 'name', width: 150 },
          { title: '联系人', dataIndex: 'contact_person', width: 100, render: (v: string) => v || '-' },
          { title: '电话', dataIndex: 'phone', width: 130, render: (v: string) => v || '-' },
          { title: '邮箱', dataIndex: 'email', width: 180, render: (v: string) => v || '-' },
          { title: '类型', dataIndex: 'supplier_type', width: 80, render: (v: string) => typeLabels[v] || v },
          { title: '地址', dataIndex: 'address', render: (v: string) => v || '-' },
        ]}
      />

      <Modal title="添加供应商" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="contact_person" label="联系人"><Input /></Form.Item>
          <Form.Item name="phone" label="电话"><Input /></Form.Item>
          <Form.Item name="email" label="邮箱"><Input /></Form.Item>
          <Form.Item name="supplier_type" label="类型" initialValue="feed">
            <Select>
              {Object.entries(typeLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="address" label="地址"><Input /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
