import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import dayjs from 'dayjs'

interface Props {
  batchId: string
  onClose: () => void
}

type FilterTab = 'all' | 'normal' | 'duplicate' | 'missing' | 'pending'

export default function BatchDetailModal({ batchId, onClose }: Props) {
  const [tab, setTab] = useState<FilterTab>('all')
  const [page, setPage] = useState(1)
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false)
  const [revokeNote, setRevokeNote] = useState('')
  const pageSize = 20

  const getBatchDetails = useAppStore((s) => s.getBatchDetails)
  const revokeImportBatch = useAppStore((s) => s.revokeImportBatch)
  const result = getBatchDetails(batchId)

  const details = result?.details || []
  const duplicateRows = result?.duplicateRows || []
  const missingRows = result?.missingFieldRows || []
  const normalRows = result?.normalRows || []
  const pendingRows = details.filter((d) => d.reviewStatus === 'pending')
  const batch = result?.batch

  const filteredRows = useMemo(() => {
    switch (tab) {
      case 'normal':
        return normalRows
      case 'duplicate':
        return duplicateRows
      case 'missing':
        return missingRows
      case 'pending':
        return pendingRows
      default:
        return details
    }
  }, [tab, details, normalRows, duplicateRows, missingRows, pendingRows])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const pageRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

  if (!batch) return null

  const isRevoked = batch.revoked

  const handleRevoke = () => {
    revokeImportBatch(batchId, revokeNote.trim() || undefined)
    setShowRevokeConfirm(false)
    onClose()
  }

  const tabs: Array<{ key: FilterTab; label: string; count: number; badge?: string }> = [
    { key: 'all', label: '全部记录', count: details.length },
    { key: 'normal', label: '正常', count: normalRows.length, badge: 'success' },
    { key: 'duplicate', label: '重复', count: duplicateRows.length, badge: 'warning' },
    { key: 'missing', label: '缺字段', count: missingRows.length, badge: 'danger' },
    { key: 'pending', label: '待复核', count: pendingRows.length, badge: 'review' },
  ]

  const fieldMappingDisplay = Object.entries(batch.fieldMapping || {}).map(([from, to]) => ({
    from,
    to,
  }))

  return (
    <div className="modal-mask">
      <div className="modal batch-detail-modal">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3 className="modal-title">导入批次详情</h3>
            {isRevoked && <span className="status-badge status-revoked">已撤回</span>}
          </div>
          <button className="btn-icon-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="batch-info-grid">
          <div className="info-item">
            <span className="info-label">文件名</span>
            <span className="info-value">{batch.fileName}</span>
          </div>
          <div className="info-item">
            <span className="info-label">导入时间</span>
            <span className="info-value">{dayjs(batch.importedAt).format('YYYY-MM-DD HH:mm')}</span>
          </div>
          <div className="info-item">
            <span className="info-label">原始行数</span>
            <span className="info-value">{batch.totalRows} 行</span>
          </div>
          <div className="info-item">
            <span className="info-label">有效行数</span>
            <span className="info-value info-value-highlight">{batch.validRows} 行</span>
          </div>
          <div className="info-item">
            <span className="info-label">文件内重复</span>
            <span className="info-value info-value-warn">{batch.duplicateInFile}</span>
          </div>
          <div className="info-item">
            <span className="info-label">系统内重复</span>
            <span className="info-value info-value-warn">{batch.duplicateInSystem}</span>
          </div>
        </div>

        <div className="batch-stats-cards">
          <div className="stat-card stat-card-blue">
            <div className="stat-card-value">{batch.detailStats?.totalImported || 0}</div>
            <div className="stat-card-label">导入总数</div>
          </div>
          <div className="stat-card stat-card-green">
            <div className="stat-card-value">{batch.detailStats?.normalRows || 0}</div>
            <div className="stat-card-label">正常记录</div>
          </div>
          <div className="stat-card stat-card-orange">
            <div className="stat-card-value">{batch.detailStats?.duplicates || 0}</div>
            <div className="stat-card-label">重复记录</div>
          </div>
          <div className="stat-card stat-card-purple">
            <div className="stat-card-value">{batch.detailStats?.pendingReview || 0}</div>
            <div className="stat-card-label">待复核</div>
          </div>
        </div>

        {batch.missingFields && batch.missingFields.length > 0 && (
          <div className="alert alert-danger">
            <strong>缺失字段警告：</strong>
            {batch.missingFields.join('、')}
          </div>
        )}

        {batch.emptyFields && Object.keys(batch.emptyFields).length > 0 && (
          <div className="alert alert-warning">
            <strong>空值字段统计：</strong>
            {Object.entries(batch.emptyFields)
              .map(([f, c]) => `${f}（${c}行）`)
              .join('、')}
          </div>
        )}

        {fieldMappingDisplay.length > 0 && (
          <div className="field-mapping-section">
            <div className="section-title">字段映射识别</div>
            <div className="field-mapping-list">
              {fieldMappingDisplay.map((m, idx) => (
                <div className="field-mapping-item" key={idx}>
                  <span className="field-from">{m.from}</span>
                  <span className="field-arrow">→</span>
                  <span className="field-to">{m.to}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="filter-tab-bar">
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`filter-tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => {
                setTab(t.key)
                setPage(1)
              }}
            >
              {t.label}
              <span className={`tab-count tab-count-${t.badge || 'default'}`}>{t.count}</span>
            </button>
          ))}
        </div>

        <div className="batch-table-wrap">
          <table className="data-table data-table-sm">
            <thead>
              <tr>
                <th>券码</th>
                <th>章节</th>
                <th>渠道</th>
                <th>用户ID</th>
                <th>系统标记</th>
                <th>复核状态</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((d) => (
                <tr key={d.id}>
                  <td className="code-col">{d.couponCode}</td>
                  <td>{d.chapter || '-'}</td>
                  <td>{d.channel || '-'}</td>
                  <td className="code-col">{d.userId}</td>
                  <td>
                    {d.isDuplicate && <span className="tag tag-warning">重复</span>}
                    {d.isAbnormal && <span className="tag tag-danger">异常</span>}
                    {!d.isDuplicate && !d.isAbnormal && (
                      <span className="tag tag-success">正常</span>
                    )}
                  </td>
                  <td>
                    {d.reviewStatus === 'pending' && (
                      <span className="tag tag-review">待复核</span>
                    )}
                    {d.reviewStatus === 'approved' && (
                      <span className="tag tag-success">通过</span>
                    )}
                    {d.reviewStatus === 'rejected' && (
                      <span className="tag tag-danger">剔除</span>
                    )}
                  </td>
                  <td className="note-col">{d.reviewNote || '-'}</td>
                </tr>
              ))}
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    暂无记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="btn-page"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              上一页
            </button>
            <span className="page-info">
              第 {page} / {totalPages} 页（共 {filteredRows.length} 条）
            </span>
            <button
              className="btn-page"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              下一页
            </button>
          </div>
        )}

        <div className="modal-footer">
          {isRevoked ? (
            <div className="revoke-info">
              <strong>已撤回：</strong>
              {batch.revokedAt && dayjs(batch.revokedAt).format('YYYY-MM-DD HH:mm')}
              {batch.revokeNote && ` — ${batch.revokeNote}`}
            </div>
          ) : (
            <>
              <button className="btn btn-default" onClick={onClose}>
                关闭
              </button>
              <button
                className="btn btn-danger"
                onClick={() => setShowRevokeConfirm(true)}
              >
                撤回本批次
              </button>
            </>
          )}
        </div>

        {showRevokeConfirm && (
          <div className="modal-mask inner-mask">
            <div className="modal modal-sm">
              <div className="modal-header">
                <h3 className="modal-title">确认撤回批次</h3>
              </div>
              <div className="modal-body">
                <p>
                  撤回后本批次 <strong>{batch.validRows}</strong> 条券码将从核验列表和结算统计中移除，
                  操作不可恢复。
                </p>
                <div className="form-group">
                  <label className="form-label">撤回说明（可选）</label>
                  <input
                    className="form-input"
                    value={revokeNote}
                    onChange={(e) => setRevokeNote(e.target.value)}
                    placeholder="例如：文件有误，重新导入"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-default"
                  onClick={() => {
                    setShowRevokeConfirm(false)
                    setRevokeNote('')
                  }}
                >
                  取消
                </button>
                <button className="btn btn-danger" onClick={handleRevoke}>
                  确认撤回
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
