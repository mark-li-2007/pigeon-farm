import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, message, Space } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { businessAPI } from '../services/api'

export default function CustomerPage() {
  const [data, setData] = useState<any[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => { loadData() }, [])

  const loadData = async () => { const res = await businessAPI.listCustomers(); setData(res.data) }

  const handleCreate = async (values: any) => {
    await businessAPI.createCustomer(values)
    message.success('客户添加成功')
    setModalOpen(false)
    form.resetFields()
    loadData()
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>👥 客户管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加客户</Button>
      </div>

      <Table dataSource={data} rowKey="id"
        columns={[
          { title: '名称', dataIndex: 'name', width: 150 },
          { title: '电话', dataIndex: 'phone', width: 130, render: (v: string) => v || '-' },
          { title: '邮箱', dataIndex: 'email', width: 180, render: (v: string) => v || '-' },
          { title: '地址', dataIndex: 'address', render: (v: string) => v || '-' },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
        ]}
      />

      <Modal title="添加客户" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="phone" label="电话"><Input /></Form.Item>
          <Form.Item name="email" label="邮箱"><Input /></Form.Item>
          <Form.Item name="address" label="地址"><Input /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
