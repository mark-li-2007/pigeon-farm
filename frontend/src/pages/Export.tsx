import { Card, Button, Space, message, Select } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { exportAPI, farmAPI } from '../services/api'
import { useEffect, useState } from 'react'

export default function ExportPage() {
  const [lofts, setLofts] = useState<any[]>([])
  const [selectedLoft, setSelectedLoft] = useState<string | undefined>()

  useEffect(() => { loadLofts() }, [])

  const loadLofts = async () => {
    try { const res = await farmAPI.listLofts(); setLofts(res.data) } catch { /* */ }
  }

  const download = async (fn: () => Promise<any>, name: string) => {
    try {
      const res = await fn()
      const blob = new Blob([res.data])
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `${name}.xlsx`; a.click()
      URL.revokeObjectURL(url)
      message.success(`${name} 导出成功`)
    } catch { message.error('导出失败') }
  }

  const items = [
    { title: '鸽子档案', desc: '导出所有鸽子基本信息（编号、脚环号、品种、性别、来源、状态等）', fn: () => exportAPI.pigeons(), name: '鸽子档案' },
    { title: '销售记录', desc: '导出售出鸽子、鸽蛋、肉鸽的所有销售记录和明细', fn: () => exportAPI.sales(), name: '销售记录' },
    { title: '采购记录', desc: '导出饲料、药品、种鸽等所有采购记录和明细', fn: () => exportAPI.purchases(), name: '采购记录' },
    { title: '饲养日志', desc: '导出选定鸽舍的每日饲养记录', fn: () => exportAPI.feeding(selectedLoft), name: '饲养日志',
      extra: (
        <Select placeholder="选择鸽舍（可选）" allowClear style={{ width: 200, marginTop: 8 }}
          onChange={v => setSelectedLoft(v)}>
          {lofts.map((l: any) => <Select.Option key={l.id} value={l.id}>{l.name}</Select.Option>)}
        </Select>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header"><h2>📥 数据导出</h2></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
        {items.map((item, i) => (
          <Card key={i} title={item.title}>
            <p style={{ color: '#888', minHeight: 40 }}>{item.desc}</p>
            {item.extra}
            <Button type="primary" icon={<DownloadOutlined />} style={{ marginTop: 12 }}
              onClick={() => download(item.fn, item.name)}>
              导出 Excel
            </Button>
          </Card>
        ))}
      </div>
    </div>
  )
}
