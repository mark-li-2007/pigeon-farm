import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Descriptions, Tag, Button, Space, Image, Upload, Modal, Form, Select, Input, message, Row, Col, Tree } from 'antd'
import { ArrowLeftOutlined, UploadOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { pigeonAPI } from '../services/api'

export default function PigeonDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [pigeon, setPigeon] = useState<any>(null)
  const [pedigree, setPedigree] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => { loadPigeon() }, [id])

  const loadPigeon = async () => {
    if (!id) return
    setLoading(true)
    try {
      const [pRes, pedRes] = await Promise.all([
        pigeonAPI.get(id),
        pigeonAPI.getPedigree(id),
      ])
      setPigeon(pRes.data)
      setPedigree(pedRes.data)
    } finally { setLoading(false) }
  }

  const handleUpload = async (file: File) => {
    if (!id) return
    try {
      await pigeonAPI.uploadPhoto(id, file)
      message.success('上传成功')
      loadPigeon()
    } catch { message.error('上传失败') }
    return false
  }

  const handleDeletePhoto = async (photoId: string) => {
    if (!id) return
    await pigeonAPI.deletePhoto(id, photoId)
    loadPigeon()
  }

  const handleUpdate = async (values: any) => {
    if (!id) return
    try {
      await pigeonAPI.update(id, values)
      message.success('更新成功')
      setEditModalOpen(false)
      loadPigeon()
    } catch (err: any) { message.error(err.response?.data?.detail || '更新失败') }
  }

  const statusColors: Record<string, string> = { active: 'green', breeding: 'orange', treatment: 'red', culled: 'default', sold: 'blue' }
  const statusLabels: Record<string, string> = { active: '正常', breeding: '育种中', treatment: '治疗中', culled: '已淘汰', sold: '已售出' }
  const genderLabels: Record<string, string> = { male: '公', female: '母', unknown: '未知' }

  function renderPedigreeNode(node: any): any {
    if (!node) return null
    return {
      title: `${node.ring_number || '?'} (${node.breed_name || '?'})`,
      key: node.id || Math.random().toString(),
      children: [
        node.father ? renderPedigreeNode(node.father) : { title: '未知', key: `${node.id || 'x'}-f` },
        node.mother ? renderPedigreeNode(node.mother) : { title: '未知', key: `${node.id || 'x'}-m` },
      ].filter(Boolean),
    }
  }

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/pigeons')} style={{ marginBottom: 16 }}>返回列表</Button>

      {pigeon && (
        <>
          <Card loading={loading} title={`🕊️ ${pigeon.ring_number}`} extra={
            <Button icon={<EditOutlined />} onClick={() => {
              form.setFieldsValue(pigeon)
              setEditModalOpen(true)
            }}>编辑</Button>
          }>
            <Row gutter={24}>
              <Col span={12}>
                <Descriptions bordered size="small" column={2}>
                  <Descriptions.Item label="系统编号">{pigeon.auto_id}</Descriptions.Item>
                  <Descriptions.Item label="脚环号">{pigeon.ring_number}</Descriptions.Item>
                  <Descriptions.Item label="品种">{pigeon.breed_name || '-'}</Descriptions.Item>
                  <Descriptions.Item label="性别">{genderLabels[pigeon.gender]}</Descriptions.Item>
                  <Descriptions.Item label="羽色">{pigeon.color || '-'}</Descriptions.Item>
                  <Descriptions.Item label="出生日期">{pigeon.birth_date || '-'}</Descriptions.Item>
                  <Descriptions.Item label="来源">{pigeon.source === 'self_raised' ? '自繁' : '购入'}</Descriptions.Item>
                  <Descriptions.Item label="状态"><Tag color={statusColors[pigeon.status]}>{statusLabels[pigeon.status]}</Tag></Descriptions.Item>
                  <Descriptions.Item label="体重(g)">{pigeon.weight_grams || '-'}</Descriptions.Item>
                  <Descriptions.Item label="位置">{[pigeon.farm_name, pigeon.loft_name, pigeon.cage_number].filter(Boolean).join(' / ') || '-'}</Descriptions.Item>
                  <Descriptions.Item label="父鸽">{pigeon.father_ring || '-'}</Descriptions.Item>
                  <Descriptions.Item label="母鸽">{pigeon.mother_ring || '-'}</Descriptions.Item>
                  <Descriptions.Item label="备注" span={2}>{pigeon.notes || '-'}</Descriptions.Item>
                  <Descriptions.Item label="标签" span={2}>{pigeon.tags || '-'}</Descriptions.Item>
                </Descriptions>
              </Col>
              <Col span={12}>
                <div style={{ marginBottom: 8 }}>
                  <Upload accept="image/*" showUploadList={false} beforeUpload={handleUpload}>
                    <Button icon={<UploadOutlined />}>上传照片</Button>
                  </Upload>
                </div>
                <Image.PreviewGroup>
                  <Space wrap>
                    {pigeon.photos?.map((p: any) => (
                      <div key={p.id} style={{ position: 'relative' }}>
                        <Image src={p.url} width={120} height={120} style={{ objectFit: 'cover', borderRadius: 8 }} />
                        <Button type="text" danger size="small" icon={<DeleteOutlined />}
                          style={{ position: 'absolute', top: 0, right: 0 }}
                          onClick={() => handleDeletePhoto(p.id)} />
                      </div>
                    ))}
                    {(!pigeon.photos || pigeon.photos.length === 0) && <span style={{ color: '#999' }}>暂无照片</span>}
                  </Space>
                </Image.PreviewGroup>
              </Col>
            </Row>
          </Card>

          <Card title="🧬 系谱图 (3代)" style={{ marginTop: 16 }}>
            {pedigree?.pedigree ? (
              <div style={{ display: 'flex', gap: 48, overflowX: 'auto' }}>
                <div>
                  <h4>父系</h4>
                  <Tree treeData={[renderPedigreeNode(pedigree.pedigree.father)].filter(Boolean)}
                    defaultExpandAll showLine />
                </div>
                <div>
                  <h4>母系</h4>
                  <Tree treeData={[renderPedigreeNode(pedigree.pedigree.mother)].filter(Boolean)}
                    defaultExpandAll showLine />
                </div>
              </div>
            ) : <span style={{ color: '#999' }}>暂无系谱数据</span>}
          </Card>
        </>
      )}

      <Modal title="编辑鸽子" open={editModalOpen} onCancel={() => setEditModalOpen(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handleUpdate}>
          <Form.Item name="ring_number" label="脚环号"><Input /></Form.Item>
          <Form.Item name="color" label="羽色"><Input /></Form.Item>
          <Form.Item name="gender" label="性别">
            <Select>
              <Select.Option value="male">公</Select.Option>
              <Select.Option value="female">母</Select.Option>
              <Select.Option value="unknown">未知</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select>
              {Object.entries(statusLabels).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="weight_grams" label="体重(g)"><Input type="number" /></Form.Item>
          <Form.Item name="notes" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="tags" label="标签"><Input placeholder="逗号分隔" /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">保存</Button></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
