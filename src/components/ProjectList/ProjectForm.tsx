import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { Project, CouponType } from '../../types'

interface ProjectFormProps {
  project: Project | null
  onClose: () => void
}

const availableChannels = [
  'APP首页',
  '微信公众号',
  '微博',
  '抖音',
  'B站',
  '新作品推荐',
  '分类推荐',
  '搜索结果',
]

const couponTypeOptions: { value: CouponType; label: string }[] = [
  { value: 'joint', label: '联名券包' },
  { value: 'single_work', label: '单作品促销券' },
  { value: 'new_work_first_read', label: '新作首读券' },
]

export default function ProjectForm({ project, onClose }: ProjectFormProps) {
  const { addProject, updateProject } = useAppStore()
  const isEditing = !!project

  const [formData, setFormData] = useState({
    workName: '',
    licensor: '',
    couponDenomination: 0,
    couponType: 'joint' as CouponType,
    distributionChannels: [] as string[],
    activityStartDate: '',
    activityEndDate: '',
    unitPrice: 0,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (project) {
      setFormData({
        workName: project.workName,
        licensor: project.licensor,
        couponDenomination: project.couponDenomination,
        couponType: project.couponType,
        distributionChannels: project.distributionChannels,
        activityStartDate: project.activityStartDate,
        activityEndDate: project.activityEndDate,
        unitPrice: project.unitPrice,
      })
    }
  }, [project])

  const handleChannelToggle = (channel: string) => {
    setFormData((prev) => ({
      ...prev,
      distributionChannels: prev.distributionChannels.includes(channel)
        ? prev.distributionChannels.filter((c) => c !== channel)
        : [...prev.distributionChannels, channel],
    }))
  }

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.workName.trim()) newErrors.workName = '请输入作品名称'
    if (!formData.licensor.trim()) newErrors.licensor = '请输入授权方'
    if (formData.couponDenomination <= 0) newErrors.couponDenomination = '面额必须大于0'
    if (formData.distributionChannels.length === 0)
      newErrors.distributionChannels = '请至少选择一个投放渠道'
    if (!formData.activityStartDate) newErrors.activityStartDate = '请选择开始日期'
    if (!formData.activityEndDate) newErrors.activityEndDate = '请选择结束日期'
    if (
      formData.activityStartDate &&
      formData.activityEndDate &&
      formData.activityStartDate > formData.activityEndDate
    ) {
      newErrors.activityEndDate = '结束日期不能早于开始日期'
    }
    if (formData.unitPrice <= 0) newErrors.unitPrice = '单价必须大于0'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    if (isEditing && project) {
      updateProject(project.id, formData)
    } else {
      addProject(formData)
    }
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEditing ? '编辑项目' : '新建合作项目'}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>作品名称 *</label>
              <input
                type="text"
                value={formData.workName}
                onChange={(e) => setFormData({ ...formData, workName: e.target.value })}
                placeholder="请输入作品名称"
                className={errors.workName ? 'error' : ''}
              />
              {errors.workName && <span className="error-text">{errors.workName}</span>}
            </div>

            <div className="form-group">
              <label>授权方 *</label>
              <input
                type="text"
                value={formData.licensor}
                onChange={(e) => setFormData({ ...formData, licensor: e.target.value })}
                placeholder="请输入授权方名称"
                className={errors.licensor ? 'error' : ''}
              />
              {errors.licensor && <span className="error-text">{errors.licensor}</span>}
            </div>

            <div className="form-group">
              <label>券包类型 *</label>
              <select
                value={formData.couponType}
                onChange={(e) =>
                  setFormData({ ...formData, couponType: e.target.value as CouponType })
                }
              >
                {couponTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>券包面额（元）*</label>
              <input
                type="number"
                value={formData.couponDenomination || ''}
                onChange={(e) =>
                  setFormData({ ...formData, couponDenomination: Number(e.target.value) })
                }
                placeholder="0.00"
                className={errors.couponDenomination ? 'error' : ''}
              />
              {errors.couponDenomination && (
                <span className="error-text">{errors.couponDenomination}</span>
              )}
            </div>

            <div className="form-group full-width">
              <label>投放渠道 *</label>
              <div className="channel-options">
                {availableChannels.map((channel) => (
                  <label
                    key={channel}
                    className={`channel-checkbox ${
                      formData.distributionChannels.includes(channel) ? 'checked' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={formData.distributionChannels.includes(channel)}
                      onChange={() => handleChannelToggle(channel)}
                    />
                    <span>{channel}</span>
                  </label>
                ))}
              </div>
              {errors.distributionChannels && (
                <span className="error-text">{errors.distributionChannels}</span>
              )}
            </div>

            <div className="form-group">
              <label>活动开始日期 *</label>
              <input
                type="date"
                value={formData.activityStartDate}
                onChange={(e) =>
                  setFormData({ ...formData, activityStartDate: e.target.value })
                }
                className={errors.activityStartDate ? 'error' : ''}
              />
              {errors.activityStartDate && (
                <span className="error-text">{errors.activityStartDate}</span>
              )}
            </div>

            <div className="form-group">
              <label>活动结束日期 *</label>
              <input
                type="date"
                value={formData.activityEndDate}
                onChange={(e) =>
                  setFormData({ ...formData, activityEndDate: e.target.value })
                }
                className={errors.activityEndDate ? 'error' : ''}
              />
              {errors.activityEndDate && (
                <span className="error-text">{errors.activityEndDate}</span>
              )}
            </div>

            <div className="form-group">
              <label>约定单价（元/张）*</label>
              <input
                type="number"
                step="0.01"
                value={formData.unitPrice || ''}
                onChange={(e) => setFormData({ ...formData, unitPrice: Number(e.target.value) })}
                placeholder="0.00"
                className={errors.unitPrice ? 'error' : ''}
              />
              {errors.unitPrice && <span className="error-text">{errors.unitPrice}</span>}
            </div>
          </div>
        </form>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            取消
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            {isEditing ? '保存修改' : '创建项目'}
          </button>
        </div>
      </div>
    </div>
  )
}
