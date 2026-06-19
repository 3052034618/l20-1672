import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'
import type { CouponDetail, SkippedRow } from '../../types'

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
  const normalRows = result?.normalRows || []
  const pendingRows = details.filter((d) => d.reviewStatus === 'pending')
  const skippedRows = result?.skippedRows || []
  const batch = result?.batch

  const isSkippedTab = tab === 'missing'
  const displayRows = useMemo(() => {
    if (isSkippedTab) return skippedRows
    switch (tab) {
      case 'normal':
        return normalRows
      case 'duplicate':
        return duplicateRows
      case 'pending':
        return pendingRows
      default:
        return details
    }
  }, [tab, isSkippedTab, details, normalRows, duplicateRows, pendingRows, skippedRows]) as Array<
    CouponDetail | SkippedRow
  >

  const totalPages = Math.max(1, Math.ceil(displayRows.length / pageSize))
  const pageRows = displayRows.slice((page - 1) * pageSize, page * pageSize)

  if (!batch) return null

  const handleExportProblemList = () => {
    if (!batch || skippedRows.length === 0) {
      alert('没有跳过记录需要导出')
      return
    }
    const detectedFieldLabels: Record<string, string> = {
      couponCode: '券码', workName: '作品名称', chapter: '章节',
      channel: '渠道', claimedAt: '领取时间', readAt: '阅读时间', userId: '用户ID',
    }
    const exportData = skippedRows.map((row) => ({
      '原始行号': row.rowIndex + 2,
      '券码': row.couponCode || '',
      '已识别字段': Object.entries(row.identifiedFields)
        .map(([k, v]) => `${detectedFieldLabels[k] || k}:${v}`)
        .join('；'),
      '缺失字段': row.missingFields.join('、'),
      '跳过原因': row.skipReason,
    }))
    const ws = XLSX.utils.json_to_sheet(exportData)
    ws['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 40 }, { wch: 30 }, { wch: 30 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '问题清单')
    XLSX.writeFile(wb, `${batch.fileName}_问题清单.xlsx`)
  }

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
    { key: 'missing', label: '缺字段/跳过', count: skippedRows.length, badge: 'danger' },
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

        {skippedRows.length > 0 && (
          <div className="alert alert-danger">
            <strong>被跳过/缺字段记录：</strong>
            共 {skippedRows.length} 行未成功写入，可在下方"缺字段/跳过"Tab 中查看具体原因
          </div>
        )}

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
          {isSkippedTab ? (
            <table className="data-table data-table-sm">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>原始行号</th>
                  <th>券码</th>
                  <th>已识别字段</th>
                  <th>缺失字段</th>
                  <th>跳过原因</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r) => {
                  const row = r as SkippedRow
                  return (
                    <tr key={`skip-${row.rowIndex}`}>
                      <td>{row.rowIndex + 2}</td>
                      <td className="code-col">{row.couponCode || <em className="text-muted">—</em>}</td>
                      <td className="note-col">
                        {Object.keys(row.identifiedFields).length > 0
                          ? Object.entries(row.identifiedFields)
                              .map(([k, v]) => `${k}:${v}`)
                              .join('；')
                          : <em className="text-muted">无</em>}
                      </td>
                      <td>
                        {row.missingFields.length > 0 ? (
                          row.missingFields.map((f) => (
                            <span key={f} className="tag tag-danger" style={{ marginRight: 4 }}>
                              {f}
                            </span>
                          ))
                        ) : (
                          <em className="text-muted">—</em>
                        )}
                      </td>
                      <td className="note-col">
                        <span className="tag tag-danger" style={{ marginRight: 4 }}>跳过</span>
                        {row.skipReason}
                      </td>
                    </tr>
                  )
                })}
                {pageRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty-cell">
                      暂无跳过记录
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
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
                {pageRows.map((d) => {
                  const row = d as CouponDetail
                  return (
                    <tr key={row.id}>
                      <td className="code-col">{row.couponCode}</td>
                      <td>{row.chapter || '-'}</td>
                      <td>{row.channel || '-'}</td>
                      <td className="code-col">{row.userId}</td>
                      <td>
                        {row.isDuplicate && <span className="tag tag-warning">重复</span>}
                        {row.isAbnormal && <span className="tag tag-danger">异常</span>}
                        {!row.isDuplicate && !row.isAbnormal && (
                          <span className="tag tag-success">正常</span>
                        )}
                      </td>
                      <td>
                        {row.reviewStatus === 'pending' && (
                          <span className="tag tag-review">待复核</span>
                        )}
                        {row.reviewStatus === 'approved' && (
                          <span className="tag tag-success">通过</span>
                        )}
                        {row.reviewStatus === 'rejected' && (
                          <span className="tag tag-danger">剔除</span>
                        )}
                      </td>
                      <td className="note-col">{row.reviewNote || '-'}</td>
                    </tr>
                  )
                })}
                {pageRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="empty-cell">
                      暂无记录
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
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
              第 {page} / {totalPages} 页（共 {displayRows.length} 条）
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
              {skippedRows.length > 0 && (
                <button className="btn btn-secondary" onClick={handleExportProblemList}>
                  导出问题清单
                </button>
              )}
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
