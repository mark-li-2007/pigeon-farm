import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Select, DatePicker, Input, message, Space, Tag, Card, Statistic } from 'antd'
import { PlusOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { breedingAPI, pigeonAPI } from '../services/api'
import dayjs from 'dayjs'

export default function BreedingPage() {
  const [pairings, setPairings] = useState<any[]>([])
  const [malePigeons, setMalePigeons] = useState<any[]>([])
  const [femalePigeons, setFemalePigeons] = useState<any[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [eggModalOpen, setEggModalOpen] = useState(false)
  const [hatchModalOpen, setHatchModalOpen] = useState(false)
  const [selectedPairing, setSelectedPairing] = useState<string | null>(null)
  const [eggRecords, setEggRecords] = useState<any[]>([])
  const [stats, setStats] = useState({ active: 0, completed: 0, failed: 0 })
  const [form] = Form.useForm()
  const [eggForm] = Form.useForm()
  const [hatchForm] = Form.useForm()

  useEffect(() => { loadPairings(); loadParents() }, [])

  const loadPairings = async () => {
    const res = await breedingAPI.listPairings()
    setPairings(res.data)
    setStats({
      active: res.data.filter((p: any) => p.status === 'active').length,
      completed: res.data.filter((p: any) => p.status === 'completed').length,
      failed: res.data.filter((p: any) => p.status === 'failed').length,
    })
  }

  const loadParents = async () => {
    try {
      const [mRes, fRes] = await Promise.all([
        pigeonAPI.getAvailableParents('male'),
        pigeonAPI.getAvailableParents('female'),
      ])
      setMalePigeons(mRes.data)
      setFemalePigeons(fRes.data)
    } catch { /* */ }
  }

  const handlePair = async (values: any) => {
    try {
      await breedingAPI.createPairing({ ...values, pairing_date: values.pairing_date.format('YYYY-MM-DD') })
      message.success('配对创建成功')
      setModalOpen(false)
      form.resetFields()
      loadPairings()
      loadParents()
    } catch (err: any) { message.error(err.response?.data?.detail || '创建失败') }
  }

  const handleComplete = async (id: string) => {
    await breedingAPI.completePairing(id)
    message.success('配对已结束')
    loadPairings()
  }

  const handleAddEgg = async (values: any) => {
    await breedingAPI.createEggRecord({ ...values, pairing_id: selectedPairing, lay_date: values.lay_date.format('YYYY-MM-DD') })
    message.success('产蛋记录已添加')
    setEggModalOpen(false)
    eggForm.resetFields()
  }

  const handleHatch = async (values: any) => {
    await breedingAPI.createHatchingRecord({ ...values, egg_record_id: selectedPairing, hatch_date: values.hatch_date.format('YYYY-MM-DD') })
    message.success('孵化记录已添加，幼鸽已自动建档')
    setHatchModalOpen(false)
    hatchForm.resetFields()
  }

  const showEggRecords = async (pairingId: string) => {
    setSelectedPairing(pairingId)
    const res = await breedingAPI.getEggRecords(pairingId)
    setEggRecords(res.data)
    setEggModalOpen(true)
  }

  const showHatchForm = (eggRecordId: string) => {
    setSelectedPairing(eggRecordId)
    setHatchModalOpen(true)
  }

  const statusColors: Record<string, string> = { active: 'processing', completed: 'success', failed: 'error' }
  const statusLabels: Record<string, string> = { active: '活跃', completed: '已完成', failed: '失败' }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>🧬 配对繁殖管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建配对</Button>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <Card size="small" style={{ flex: 1 }}><Statistic title="活跃配对" value={stats.active} valueStyle={{ color: '#1890ff' }} /></Card>
        <Card size="small" style={{ flex: 1 }}><Statistic title="已完成" value={stats.completed} valueStyle={{ color: '#52c41a' }} /></Card>
        <Card size="small" style={{ flex: 1 }}><Statistic title="失败" value={stats.failed} valueStyle={{ color: '#ff4d4f' }} /></Card>
      </div>

      <Table dataSource={pairings} rowKey="id" pagination={{ pageSize: 20 }}
        columns={[
          { title: '公鸽', dataIndex: 'male_ring', width: 130 },
          { title: '母鸽', dataIndex: 'female_ring', width: 130 },
          { title: '配对笼位', dataIndex: 'cage_number', width: 100 },
          { title: '配对日期', dataIndex: 'pairing_date', width: 110 },
          { title: '结束日期', dataIndex: 'end_date', width: 110, render: (v: string) => v || '-' },
          {
            title: '状态', dataIndex: 'status', width: 90,
            render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v]}</Tag>,
          },
          { title: '备注', dataIndex: 'notes', render: (v: string) => v || '-' },
          {
            title: '操作', width: 250, render: (_: any, r: any) => (
              <Space>
                {r.status === 'active' && (
                  <Button size="small" onClick={() => showEggRecords(r.id)}>产蛋记录</Button>
                )}
                {r.status === 'active' && (
                  <Button size="small" icon={<CheckCircleOutlined />} onClick={() => handleComplete(r.id)}>结束配对</Button>
                )}
              </Space>
            ),
          },
        ]}
      />

      {/* Pairing Modal */}
      <Modal title="新建配对" open={modalOpen} onCancel={() => setModalOpen(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handlePair}>
          <Form.Item name="male_pigeon_id" label="公鸽" rules={[{ required: true }]}>
            <Select showSearch placeholder="选择公鸽" filterOption={(inp, opt) =>
              (opt?.children as string)?.toLowerCase().includes(inp.toLowerCase())
            }>
              {malePigeons.map((p: any) => (
                <Select.Option key={p.id} value={p.id}>{p.ring_number} ({p.breed_name} | {p.color})</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="female_pigeon_id" label="母鸽" rules={[{ required: true }]}>
            <Select showSearch placeholder="选择母鸽" filterOption={(inp, opt) =>
              (opt?.children as string)?.toLowerCase().includes(inp.toLowerCase())
            }>
              {femalePigeons.map((p: any) => (
                <Select.Option key={p.id} value={p.id}>{p.ring_number} ({p.breed_name} | {p.color})</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="cage_id" label="配对笼位" rules={[{ required: true }]}>
            <Input placeholder="输入笼位ID（后续版本会做成选择器）" />
          </Form.Item>
          <Form.Item name="pairing_date" label="配对日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">创建配对</Button></Form.Item>
        </Form>
      </Modal>

      {/* Egg Record Modal */}
      <Modal title="产蛋记录" open={eggModalOpen} onCancel={() => setEggModalOpen(false)} footer={null} width={500}>
        <div style={{ marginBottom: 16 }}>
          {eggRecords.length > 0 ? (
            <Table dataSource={eggRecords} rowKey="id" size="small" pagination={false}
              columns={[
                { title: '产蛋日期', dataIndex: 'lay_date' },
                { title: '蛋数', dataIndex: 'egg_count' },
                { title: '受精数', dataIndex: 'fertile_count', render: (v: any) => v ?? '-' },
                {
                  title: '操作', render: (_: any, r: any) => (
                    <Button size="small" type="link" onClick={() => {
                      setEggModalOpen(false)
                      showHatchForm(r.id)
                    }}>记录孵化</Button>
                  ),
                },
              ]}
            />
          ) : <p style={{ color: '#999' }}>暂无产蛋记录</p>}
        </div>
        <Form form={eggForm} layout="vertical" onFinish={handleAddEgg}>
          <Form.Item name="lay_date" label="产蛋日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="egg_count" label="蛋数" initialValue={2}><Input type="number" /></Form.Item>
          <Form.Item name="fertile_count" label="受精蛋数"><Input type="number" /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">记录产蛋</Button></Form.Item>
        </Form>
      </Modal>

      {/* Hatching Modal */}
      <Modal title="记录孵化" open={hatchModalOpen} onCancel={() => setHatchModalOpen(false)} footer={null}>
        <Form form={hatchForm} layout="vertical" onFinish={handleHatch}>
          <Form.Item name="hatch_date" label="出壳日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="chicks_count" label="出壳幼鸽数" initialValue={0}><Input type="number" /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">记录孵化</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
