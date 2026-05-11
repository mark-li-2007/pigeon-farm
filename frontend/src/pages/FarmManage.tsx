import { useEffect, useState } from 'react'
import { Tabs, Table, Button, Modal, Form, Input, Select, InputNumber, message, Space } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { farmAPI } from '../services/api'

export default function FarmManagePage() {
  const [farms, setFarms] = useState<any[]>([])
  const [lofts, setLofts] = useState<any[]>([])
  const [cages, setCages] = useState<any[]>([])
  const [selectedFarm, setSelectedFarm] = useState<string | null>(null)
  const [selectedLoft, setSelectedLoft] = useState<string | null>(null)
  const [farmModal, setFarmModal] = useState(false)
  const [loftModal, setLoftModal] = useState(false)
  const [cageModal, setCageModal] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => { loadFarms() }, [])
  useEffect(() => { if (selectedFarm) loadLofts() }, [selectedFarm])
  useEffect(() => { if (selectedLoft) loadCages() }, [selectedLoft])

  const loadFarms = async () => { const r = await farmAPI.listFarms(); setFarms(r.data) }
  const loadLofts = async () => { const r = await farmAPI.listLofts(selectedFarm || undefined); setLofts(r.data) }
  const loadCages = async () => { const r = await farmAPI.listCages(selectedLoft || undefined); setCages(r.data) }

  const handleAddFarm = async (v: any) => { await farmAPI.createFarm(v); message.success('基地创建成功'); setFarmModal(false); loadFarms() }
  const handleAddLoft = async (v: any) => {
    await farmAPI.createLoft({ ...v, farm_id: selectedFarm }); message.success('鸽舍创建成功'); setLoftModal(false); loadLofts()
  }
  const handleAddCages = async (v: any) => {
    await farmAPI.createCageBatch({ loft_id: selectedLoft, cage_number: v.cage_number, max_capacity: v.max_capacity || 2 }, v.count || 1)
    message.success('笼位创建成功'); setCageModal(false); loadCages()
  }

  const statusColors: Record<string, string> = { available: 'green', occupied: 'blue', under_maintenance: 'red' }
  const statusLabels: Record<string, string> = { available: '空闲', occupied: '已占用', under_maintenance: '维护中' }

  return (
    <div>
      <div className="page-header"><h2>🏠 鸽舍管理</h2></div>

      <Tabs activeKey={selectedFarm || undefined} onChange={(key) => { setSelectedFarm(key); setSelectedLoft(null) }}
        tabBarExtraContent={<Button icon={<PlusOutlined />} onClick={() => setFarmModal(true)}>添加基地</Button>}
        items={farms.map((f: any) => ({
          key: f.id, label: `${f.name} (${f.loft_count || 0}间鸽舍)`,
          children: (
            <div>
              <p style={{ color: '#888', marginBottom: 16 }}>📍 {f.address || '未设置地址'} | 📞 {f.contact_phone || '未设置电话'}</p>

              <div style={{ marginBottom: 16, fontWeight: 'bold' }}>
                鸽舍列表
                <Button type="link" icon={<PlusOutlined />} onClick={() => { setSelectedFarm(f.id); setLoftModal(true) }}>添加鸽舍</Button>
              </div>

              <Table dataSource={lofts} rowKey="id" size="small" pagination={false}
                columns={[
                  { title: '名称', dataIndex: 'name' },
                  { title: '类型', dataIndex: 'loft_type', render: (v: string) => ({ breeding: '育种', racing: '赛飞', fattening: '育肥' }[v] || v) },
                  { title: '笼位数', dataIndex: 'cage_count' },
                  { title: '容量', dataIndex: 'capacity' },
                  {
                    title: '操作', render: (_: any, r: any) => (
                      <Button type="link" size="small" onClick={() => { setSelectedLoft(r.id) }}>查看笼位</Button>
                    ),
                  },
                ]}
                onRow={(r) => ({
                  onClick: () => setSelectedLoft(r.id),
                  style: { background: selectedLoft === r.id ? '#e6f7ff' : undefined, cursor: 'pointer' },
                })}
              />

              {selectedLoft && (
                <div style={{ marginTop: 24 }}>
                  <div style={{ marginBottom: 16, fontWeight: 'bold' }}>
                    笼位布局
                    <Button type="link" icon={<PlusOutlined />} onClick={() => setCageModal(true)}>批量添加笼位</Button>
                  </div>

                  <div className="cage-grid">
                    {cages.map((c: any) => (
                      <div key={c.id} className={`cage-cell ${c.status}`}>
                        <div className="cage-number">{c.cage_number}</div>
                        {c.pigeons?.map((p: any) => (
                          <div key={p.id} className="cage-pigeon" title={`${p.ring_number} | ${p.gender === 'male' ? '♂' : '♀'}`}>
                            {p.gender === 'male' ? '♂' : '♀'} {p.ring_number}
                          </div>
                        ))}
                        {(!c.pigeons || c.pigeons.length === 0) && (
                          <div style={{ fontSize: 11, color: '#bbb' }}>{statusLabels[c.status]}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ),
        }))}
      />

      <Modal title="添加基地" open={farmModal} onCancel={() => setFarmModal(false)} footer={null}>
        <Form layout="vertical" onFinish={handleAddFarm}>
          <Form.Item name="name" label="基地名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="address" label="地址"><Input /></Form.Item>
          <Form.Item name="contact_person" label="负责人"><Input /></Form.Item>
          <Form.Item name="contact_phone" label="电话"><Input /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">创建</Button></Form.Item>
        </Form>
      </Modal>

      <Modal title="添加鸽舍" open={loftModal} onCancel={() => setLoftModal(false)} footer={null}>
        <Form layout="vertical" onFinish={handleAddLoft}>
          <Form.Item name="name" label="鸽舍名称" rules={[{ required: true }]}><Input placeholder="如: A栋" /></Form.Item>
          <Form.Item name="loft_type" label="类型" initialValue="breeding">
            <Select>
              <Select.Option value="breeding">育种舍</Select.Option>
              <Select.Option value="racing">赛飞舍</Select.Option>
              <Select.Option value="fattening">育肥舍</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="描述"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">创建</Button></Form.Item>
        </Form>
      </Modal>

      <Modal title="批量添加笼位" open={cageModal} onCancel={() => setCageModal(false)} footer={null}>
        <Form layout="vertical" onFinish={handleAddCages}>
          <Form.Item name="cage_number" label="笼位前缀" rules={[{ required: true }]}><Input placeholder="如: A-1" /></Form.Item>
          <Form.Item name="count" label="数量" initialValue={10}><InputNumber min={1} max={500} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="max_capacity" label="每笼最大容量" initialValue={2}><InputNumber min={1} max={4} style={{ width: '100%' }} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">批量创建</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
