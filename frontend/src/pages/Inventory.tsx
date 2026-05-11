import { useEffect, useState } from 'react'
import { Table, Button, Modal, InputNumber, message, Tag, Select } from 'antd'
import { WarningOutlined } from '@ant-design/icons'
import { businessAPI } from '../services/api'

export default function InventoryPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<string | undefined>()
  const [lowStockOnly, setLowStockOnly] = useState(false)

  useEffect(() => { loadData() }, [filter, lowStockOnly])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await businessAPI.listInventory({ item_type: filter, low_stock: lowStockOnly })
      setData(res.data)
    } finally { setLoading(false) }
  }

  const handleSetAlert = async (id: string) => {
    Modal.confirm({
      title: '设置库存预警线',
      content: <InputNumber id="alert-input" min={0} step={1} style={{ width: '100%' }} placeholder="输入最低库存量" />,
      onOk: async () => {
        const val = parseFloat((document.getElementById('alert-input') as HTMLInputElement)?.value || '0')
        await businessAPI.updateInventory(id, val)
        message.success('已更新')
        loadData()
      },
    })
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>📦 库存管理</h2>
        <div>
          <Select placeholder="物品类型" allowClear style={{ width: 120, marginRight: 8 }}
            onChange={v => setFilter(v)}>
            <Select.Option value="feed">饲料</Select.Option>
            <Select.Option value="medicine">药品</Select.Option>
          </Select>
          <Button type={lowStockOnly ? 'primary' : 'default'} icon={<WarningOutlined />}
            onClick={() => setLowStockOnly(!lowStockOnly)}>
            {lowStockOnly ? '显示全部' : '库存不足'}
          </Button>
        </div>
      </div>

      <Table dataSource={data} rowKey="id" loading={loading} pagination={false}
        columns={[
          { title: '品名', dataIndex: 'item_name', width: 150 },
          {
            title: '类型', dataIndex: 'item_type', width: 80,
            render: (v: string) => <Tag>{v === 'feed' ? '饲料' : '药品'}</Tag>,
          },
          {
            title: '当前库存', dataIndex: 'current_stock', width: 120,
            render: (v: number, r: any) => {
              const low = v <= r.min_stock_alert && r.min_stock_alert > 0
              return <span style={{ color: low ? 'red' : undefined, fontWeight: low ? 'bold' : undefined }}>
                {v} {r.unit} {low && '⚠️'}
              </span>
            },
          },
          { title: '单位', dataIndex: 'unit', width: 60 },
          { title: '预警线', dataIndex: 'min_stock_alert', width: 100, render: (v: number) => v > 0 ? `${v}` : '未设置' },
          {
            title: '操作', width: 100, render: (_: any, r: any) => (
              <Button type="link" size="small" onClick={() => handleSetAlert(r.id)}>设置预警</Button>
            ),
          },
        ]}
      />
    </div>
  )
}
