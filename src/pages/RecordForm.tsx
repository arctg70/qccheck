import React, { useEffect, useState } from 'react'
import { Modal, Form, Input, Select, DatePicker, message, Upload, Image } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { CheckRecord } from '../types'
import * as api from '../api/records'

interface Props {
  visible: boolean
  record?: CheckRecord
  onCancel: () => void
  onSuccess: () => void
}

export default function RecordForm({ visible, record, onCancel, onSuccess }: Props) {
  const [form] = Form.useForm()
  const [photos, setPhotos] = useState<string[]>([])
  const isEdit = !!record

  useEffect(() => {
    if (visible) {
      if (record) {
        const parsedPhotos = JSON.parse(record.photos || '[]')
        setPhotos(parsedPhotos)
        form.setFieldsValue({
          ...record,
          check_date: record.check_date ? dayjs(record.check_date) : dayjs(),
        })
      } else {
        form.resetFields()
        form.setFieldValue('check_date', dayjs())
        form.setFieldValue('completion_status', '未开始')
        setPhotos([])
      }
    }
  }, [visible, record, form])

  const handleAddPhotos = async () => {
    const paths = await api.selectPhotos()
    if (paths && paths.length > 0) {
      setPhotos(prev => [...prev, ...paths])
    }
  }

  const handleRemovePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index))
  }

  const handleOk = async () => {
    try {
      const values = await form.validateFields()
      const data: CheckRecord = {
        ...values,
        check_date: values.check_date ? values.check_date.format('YYYY-MM-DD') : '',
        photos: JSON.stringify(photos),
      }

      if (isEdit) {
        await api.updateRecord(record!.id!, data)
        message.success('更新成功')
      } else {
        await api.createRecord(data)
        message.success('创建成功')
      }
      onSuccess()
    } catch (err: any) {
      if (err.errorFields) return
      message.error('操作失败: ' + err.message)
    }
  }

  return (
    <Modal
      title={isEdit ? '编辑检查记录' : '新增检查记录'}
      open={visible}
      onOk={handleOk}
      onCancel={onCancel}
      width={720}
      destroyOnClose
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item name="project_name" label="工程名称" rules={[{ required: true, message: '请输入工程名称' }]}>
          <Input placeholder="请输入工程名称" />
        </Form.Item>

        <Form.Item name="location" label="位置">
          <Input placeholder="如：3号楼-2层-走廊" />
        </Form.Item>

        <Form.Item name="construction_unit" label="施工单位">
          <Input placeholder="请输入施工单位" />
        </Form.Item>

        <Form.Item name="problem_description" label="问题描述" rules={[{ required: true, message: '请输入问题描述' }]}>
          <Input.TextArea rows={3} placeholder="请描述检查发现的问题" />
        </Form.Item>

        <Form.Item name="inspector" label="检查人" rules={[{ required: true, message: '请输入检查人' }]}>
          <Input placeholder="请输入检查人" />
        </Form.Item>

        <Form.Item name="check_date" label="日期" rules={[{ required: true, message: '请选择日期' }]}>
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item name="defect_type" label="缺陷类型">
          <Select
            placeholder="请选择缺陷类型"
            allowClear
            options={[
              { value: '外观缺陷', label: '外观缺陷' },
              { value: '尺寸偏差', label: '尺寸偏差' },
              { value: '材料问题', label: '材料问题' },
              { value: '施工工艺', label: '施工工艺' },
              { value: '安全隐患', label: '安全隐患' },
              { value: '功能缺陷', label: '功能缺陷' },
              { value: '其他', label: '其他' },
            ]}
          />
        </Form.Item>

        <Form.Item name="rectification_plan" label="整改方案">
          <Input.TextArea rows={3} placeholder="请描述整改方案" />
        </Form.Item>

        <Form.Item name="follow_up" label="跟进情况">
          <Input.TextArea rows={2} placeholder="跟进情况说明" />
        </Form.Item>

        <Form.Item name="completion_status" label="完成情况">
          <Select
            options={[
              { value: '未开始', label: '未开始' },
              { value: '进行中', label: '进行中' },
              { value: '已完成', label: '已完成' },
            ]}
          />
        </Form.Item>

        <Form.Item label="照片">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {photos.map((src, index) => (
              <div key={index} style={{ position: 'relative', width: 100, height: 100 }}>
                <Image
                  src={`file://${src}`}
                  style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 4 }}
                  preview={{ src: `file://${src}` }}
                />
                <DeleteOutlined
                  onClick={() => handleRemovePhoto(index)}
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    color: '#ff4d4f',
                    fontSize: 16,
                    cursor: 'pointer',
                    background: '#fff',
                    borderRadius: '50%',
                    padding: 2,
                  }}
                />
              </div>
            ))}
            <div
              onClick={handleAddPhotos}
              style={{
                width: 100,
                height: 100,
                border: '1px dashed #d9d9d9',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexDirection: 'column',
                color: '#999',
              }}
            >
              <PlusOutlined style={{ fontSize: 24 }} />
              <span style={{ fontSize: 12, marginTop: 4 }}>添加照片</span>
            </div>
          </div>
        </Form.Item>
      </Form>
    </Modal>
  )
}
