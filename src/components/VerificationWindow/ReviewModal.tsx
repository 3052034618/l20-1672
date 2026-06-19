import { useState } from 'react'
import type { ReviewStatus, CouponDetail } from '../../types'

interface ReviewModalProps {
  details: CouponDetail[]
  isBatch: boolean
  onConfirm: (status: ReviewStatus, note?: string) => void
  onCancel: () => void
}

export default function ReviewModal({ details, isBatch, onConfirm, onCancel }: ReviewModalProps) {
  const [status, setStatus] = useState<ReviewStatus>('approved')
  const [note, setNote] = useState('')

  const handleSubmit = () => {
    onConfirm(status, note.trim() || undefined)
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal review-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isBatch ? `批量复核（${details.length} 条）` : '复核记录'}</h3>
          <button className="modal-close" onClick={onCancel}>
            ×
          </button>
        </div>

        <div className="modal-body">
          {!isBatch && details[0] && (
            <div className="review-detail-info">
              <div className="info-row">
                <span className="info-label">券码：</span>
                <span className="coupon-code">{details[0].couponCode}</span>
              </div>
              <div className="info-row">
                <span className="info-label">作品/章节：</span>
                <span>
                  {details[0].workName} - {details[0].chapter}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">渠道：</span>
                <span>{details[0].channel}</span>
              </div>
              <div className="info-row">
                <span className="info-label">用户ID：</span>
                <span>{details[0].userId}</span>
              </div>
              <div className="info-row">
                <span className="info-label">当前标记：</span>
                <span>
                  {details[0].isDuplicate && (
                    <span className="status-tag status-warning">重复领取</span>
                  )}
                  {details[0].isAbnormal && (
                    <span className="status-tag status-danger">异常记录</span>
                  )}
                  {details[0].abnormalReason && (
                    <span className="abnormal-reason">（{details[0].abnormalReason}）</span>
                  )}
                </span>
              </div>
              {details[0].reviewNote && (
                <div className="info-row">
                  <span className="info-label">上次备注：</span>
                  <span className="review-note-old">{details[0].reviewNote}</span>
                </div>
              )}
            </div>
          )}

          <div className="form-group">
            <label>复核结果 *</label>
            <div className="review-options">
              <label className={`review-option ${status === 'approved' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="reviewStatus"
                  checked={status === 'approved'}
                  onChange={() => setStatus('approved')}
                />
                <span className="review-option-icon">✓</span>
                <span className="review-option-text">
                  <strong>复核通过</strong>
                  <small>确认为有效记录，纳入结算</small>
                </span>
              </label>
              <label className={`review-option ${status === 'rejected' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="reviewStatus"
                  checked={status === 'rejected'}
                  onChange={() => setStatus('rejected')}
                />
                <span className="review-option-icon">✕</span>
                <span className="review-option-text">
                  <strong>剔除</strong>
                  <small>确认无效，排除出结算</small>
                </span>
              </label>
            </div>
          </div>

          <div className="form-group">
            <label>复核备注（可选）</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="请填写复核意见，便于后续追溯..."
              rows={3}
              className="review-note-input"
            />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            确认{status === 'approved' ? '通过' : '剔除'}
          </button>
        </div>
      </div>
    </div>
  )
}
