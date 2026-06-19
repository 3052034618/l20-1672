import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { CouponDetail, ImportPreviewResult, ReviewStatus } from '../../types'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'
import ImportPreview from './ImportPreview'
import ReviewModal from './ReviewModal'
import BatchDetailModal from './BatchDetailModal'
import BatchCompareModal from './BatchCompareModal'

type ViewMode = 'work' | 'chapter' | 'channel'
type FilterType =
  | 'all'
  | 'abnormal'
  | 'duplicate'
  | 'review'
  | 'approved'
  | 'rejected'
  | 'normal'

export default function VerificationWindow() {
  const {
    projects,
    couponDetails,
    importBatches: allImportBatches,
    selectedProjectId,
    setSelectedProjectId,
    getVerificationStats,
    previewImport,
    confirmImport,
    reviewCoupon,
    batchReviewCoupons,
    getImportBatches,
  } = useAppStore()

  const [viewMode, setViewMode] = useState<ViewMode>('work')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const [batchDetailBatchId, setBatchDetailBatchId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [importPreview, setImportPreview] = useState<ImportPreviewResult | null>(null)
  const [importFileData, setImportFileData] = useState<any[]>([])
  const [reviewModal, setReviewModal] = useState<{
    details: CouponDetail[]
    isBatch: boolean
  } | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showBatchCompare, setShowBatchCompare] = useState(false)

  const selectedProject = projects.find((p) => p.id === selectedProjectId)

  const activeBatchIdsForProject = useMemo(() => {
    const projectBatches = allImportBatches.filter(
      (b) => b.projectId === selectedProjectId && !b.revoked
    )
    return new Set(projectBatches.map((b) => b.id))
  }, [allImportBatches, selectedProjectId])

  const projectDetails = useMemo(
    () =>
      couponDetails.filter(
        (d) =>
          d.projectId === selectedProjectId &&
          activeBatchIdsForProject.has(d.importBatchId) &&
          (!selectedBatchId || d.importBatchId === selectedBatchId)
      ),
    [couponDetails, selectedProjectId, activeBatchIdsForProject, selectedBatchId]
  )

  const stats = useMemo(() => {
    if (!selectedProjectId) return null
    return getVerificationStats(selectedProjectId)
  }, [selectedProjectId, getVerificationStats, couponDetails, allImportBatches])

  const importBatches = useMemo(() => {
    if (!selectedProjectId) return []
    return getImportBatches(selectedProjectId)
  }, [selectedProjectId, getImportBatches, allImportBatches])

  const filteredDetails = useMemo(() => {
    let filtered = [...projectDetails]

    switch (filterType) {
      case 'abnormal':
        filtered = filtered.filter((d) => d.isAbnormal)
        break
      case 'duplicate':
        filtered = filtered.filter((d) => d.isDuplicate)
        break
      case 'review':
        filtered = filtered.filter((d) => d.reviewStatus === 'pending')
        break
      case 'approved':
        filtered = filtered.filter((d) => d.reviewStatus === 'approved')
        break
      case 'rejected':
        filtered = filtered.filter((d) => d.reviewStatus === 'rejected')
        break
      case 'normal':
        filtered = filtered.filter(
          (d) => !d.isAbnormal && !d.isDuplicate
        )
        break
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (d) =>
          d.couponCode.toLowerCase().includes(term) ||
          d.chapter.toLowerCase().includes(term) ||
          d.channel.toLowerCase().includes(term) ||
          d.userId.toLowerCase().includes(term) ||
          (d.reviewNote && d.reviewNote.toLowerCase().includes(term))
      )
    }

    return filtered
  }, [projectDetails, filterType, searchTerm])

  const handleImport = async () => {
    try {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.xlsx,.xls,.csv'
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (!file || !selectedProjectId) return

        const reader = new FileReader()
        reader.onload = (event) => {
          const data = event.target?.result
          const workbook = XLSX.read(data, { type: 'binary' })
          const sheetName = workbook.SheetNames[0]
          const sheet = workbook.Sheets[sheetName]
          const jsonData = XLSX.utils.sheet_to_json(sheet) as any[]

          const existingCodes = couponDetails
            .filter((d) => d.projectId === selectedProjectId)
            .map((d) => d.couponCode)

          const preview = previewImport(
            jsonData,
            file.name,
            selectedProjectId,
            existingCodes
          )
          setImportPreview(preview)
          setImportFileData(jsonData)
        }
        reader.readAsBinaryString(file)
      }
      input.click()
    } catch (error) {
      alert('导入失败，请检查文件格式')
    }
  }

  const handleConfirmImport = () => {
    if (!importPreview || !selectedProjectId) return
    const batch = confirmImport(importPreview, selectedProjectId)
    alert(`成功导入 ${batch.validRows} 条记录\n重复和异常记录已标记为"待复核"，请在核验窗口处理。`)
    setImportPreview(null)
    setFilterType('review')
  }

  const handleSingleReview = (detail: CouponDetail) => {
    setReviewModal({ details: [detail], isBatch: false })
  }

  const handleBatchReview = () => {
    if (selectedIds.size === 0) {
      alert('请先勾选需要复核的记录')
      return
    }
    const details = projectDetails.filter((d) => selectedIds.has(d.id))
    setReviewModal({ details, isBatch: true })
  }

  const handleConfirmReview = (status: ReviewStatus, note?: string) => {
    if (!reviewModal) return
    if (reviewModal.isBatch) {
      batchReviewCoupons(
        reviewModal.details.map((d) => d.id),
        status,
        note
      )
    } else {
      reviewCoupon(reviewModal.details[0].id, status, note)
    }
    setSelectedIds(new Set())
    setReviewModal(null)
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredDetails.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredDetails.map((d) => d.id)))
    }
  }

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
  }

  const getRowClassName = (detail: CouponDetail) => {
    if (detail.reviewStatus === 'rejected') return 'row-rejected'
    if (detail.isAbnormal && detail.reviewStatus !== 'approved') return 'row-abnormal'
    if (detail.isDuplicate && detail.reviewStatus !== 'approved') return 'row-duplicate'
    if (detail.reviewStatus === 'pending') return 'row-pending'
    return ''
  }

  const renderStatsCards = () => {
    if (!stats) return null
    return (
      <div className="stats-cards">
        <div className="stat-card">
          <div className="stat-value">{stats.totalClaimed}</div>
          <div className="stat-label">领取总量</div>
        </div>
        <div className="stat-card stat-success">
          <div className="stat-value">{stats.totalRead}</div>
          <div className="stat-label">实际阅读量</div>
        </div>
        <div className="stat-card stat-warning">
          <div className="stat-value">{stats.duplicateCount}</div>
          <div className="stat-label">重复领取</div>
        </div>
        <div className="stat-card stat-danger">
          <div className="stat-value">{stats.abnormalCount}</div>
          <div className="stat-label">异常记录</div>
        </div>
        <div className="stat-card stat-pending">
          <div className="stat-value">{stats.pendingReviewCount}</div>
          <div className="stat-label">待复核</div>
        </div>
        <div className="stat-card stat-approved">
          <div className="stat-value">{stats.approvedCount}</div>
          <div className="stat-label">复核通过</div>
        </div>
        <div className="stat-card stat-rejected">
          <div className="stat-value">{stats.rejectedCount}</div>
          <div className="stat-label">已剔除</div>
        </div>
      </div>
    )
  }

  const renderGroupStats = () => {
    if (!stats) return null

    let data: Record<string, { claimed: number; read: number; valid: number }> = {}
    let title = ''

    switch (viewMode) {
      case 'work':
        data = stats.byWork
        title = '按作品统计'
        break
      case 'chapter':
        data = stats.byChapter
        title = '按章节统计'
        break
      case 'channel':
        data = stats.byChannel
        title = '按渠道统计'
        break
    }

    return (
      <div className="group-stats">
        <div className="group-stats-header">
          <h4>{title}</h4>
          <div className="view-toggle">
            <button
              className={viewMode === 'work' ? 'active' : ''}
              onClick={() => setViewMode('work')}
            >
              作品
            </button>
            <button
              className={viewMode === 'chapter' ? 'active' : ''}
              onClick={() => setViewMode('chapter')}
            >
              章节
            </button>
            <button
              className={viewMode === 'channel' ? 'active' : ''}
              onClick={() => setViewMode('channel')}
            >
              渠道
            </button>
          </div>
        </div>
        <div className="group-stats-grid">
          {Object.entries(data).map(([key, value]) => (
            <div key={key} className="group-stat-item">
              <div className="group-stat-name">{key}</div>
              <div className="group-stat-numbers">
                <span>领取: {value.claimed}</span>
                <span>阅读: {value.read}</span>
                <span className="read-rate">
                  有效结算: {value.valid}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!selectedProjectId) {
    return (
      <div className="verification-window">
        <div className="page-header">
          <div>
            <h2>券包核验窗口</h2>
            <p className="subtitle">核验券码使用明细，标记异常记录</p>
          </div>
        </div>
        <div className="empty-state">
          <p>请从合作项目列表选择一个项目进行核验</p>
        </div>
      </div>
    )
  }

  return (
    <div className="verification-window">
      <div className="page-header">
        <div>
          <h2>券包核验窗口</h2>
          <p className="subtitle">
            当前项目：<strong>{selectedProject?.workName}</strong> - {selectedProject?.licensor}
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleImport}>
            导入明细
          </button>
          <select
            className="project-select"
            value={selectedProjectId}
            onChange={(e) => {
              setSelectedProjectId(e.target.value)
              setSelectedIds(new Set())
            }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.workName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {importBatches.length > 0 && (
        <div className="import-batches-section">
          <div className="batches-section-header">
            <span className="batches-label">
              导入批次
              <span className="batches-sub">
                {importBatches.filter((b) => !b.revoked).length} 个有效批次
              </span>
            </span>
            <div className="batches-filter-actions">
              <button
                className={`mini-btn ${!selectedBatchId ? 'active' : ''}`}
                onClick={() => {
                  setSelectedBatchId(null)
                  setSelectedIds(new Set())
                }}
              >
                全部
              </button>
              {importBatches.filter((b) => !b.revoked).length >= 2 && (
                <button
                  className="mini-btn"
                  onClick={() => setShowBatchCompare(true)}
                >
                  批次对比
                </button>
              )}
              {importBatches.map((b) => (
                <button
                  key={b.id}
                  className={`mini-btn ${selectedBatchId === b.id ? 'active' : ''} ${
                    b.revoked ? 'mini-btn-revoked' : ''
                  }`}
                  onClick={() => {
                    setSelectedBatchId(selectedBatchId === b.id ? null : b.id)
                    setSelectedIds(new Set())
                  }}
                  disabled={b.revoked}
                >
                  {b.revoked ? '(已撤回)' : ''}
                  {dayjs(b.importedAt).format('MM-DD HH:mm')}
                </button>
              ))}
            </div>
          </div>
          <div className="batches-grid">
            {importBatches.map((batch) => (
              <div
                key={batch.id}
                className={`batch-card ${batch.revoked ? 'batch-card-revoked' : ''} ${
                  selectedBatchId === batch.id ? 'batch-card-active' : ''
                }`}
                onClick={() => {
                  if (!batch.revoked) {
                    setSelectedBatchId(
                      selectedBatchId === batch.id ? null : batch.id
                    )
                    setSelectedIds(new Set())
                  }
                }}
              >
                <div className="batch-card-header">
                  <span
                    className={`batch-card-status ${
                      batch.revoked ? 'revoked' : 'active'
                    }`}
                  >
                    {batch.revoked ? '已撤回' : '有效'}
                  </span>
                  <span className="batch-card-time">
                    {dayjs(batch.importedAt).format('MM-DD HH:mm')}
                  </span>
                </div>
                <div className="batch-card-filename" title={batch.fileName}>
                  {batch.fileName}
                </div>
                <div className="batch-card-stats">
                  <div>
                    <span className="label">导入</span>
                    <span className="value">{batch.validRows}</span>
                  </div>
                  <div>
                    <span className="label">重复</span>
                    <span className="value warn">
                      {batch.duplicateInFile + batch.duplicateInSystem}
                    </span>
                  </div>
                  <div>
                    <span className="label">待复核</span>
                    <span className="value review">
                      {batch.detailStats?.pendingReview || 0}
                    </span>
                  </div>
                </div>
                <div className="batch-card-actions">
                  <button
                    className="btn-link"
                    onClick={(e) => {
                      e.stopPropagation()
                      setBatchDetailBatchId(batch.id)
                    }}
                  >
                    查看详情
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {renderStatsCards()}
      {renderGroupStats()}

      <div className="detail-section">
        <div className="detail-header">
          <h4>券码明细</h4>
          <div className="detail-filters">
            <div className="filter-tabs">
              <button
                className={filterType === 'all' ? 'active' : ''}
                onClick={() => setFilterType('all')}
              >
                全部
              </button>
              <button
                className={filterType === 'normal' ? 'active' : ''}
                onClick={() => setFilterType('normal')}
              >
                正常
              </button>
              <button
                className={filterType === 'duplicate' ? 'active' : ''}
                onClick={() => setFilterType('duplicate')}
              >
                重复
              </button>
              <button
                className={filterType === 'abnormal' ? 'active' : ''}
                onClick={() => setFilterType('abnormal')}
              >
                异常
              </button>
              <button
                className={`${filterType === 'review' ? 'active' : ''} review-filter`}
                onClick={() => setFilterType('review')}
              >
                待复核
                {stats && stats.pendingReviewCount > 0 && (
                  <span className="badge">{stats.pendingReviewCount}</span>
                )}
              </button>
              <button
                className={filterType === 'approved' ? 'active' : ''}
                onClick={() => setFilterType('approved')}
              >
                已通过
              </button>
              <button
                className={filterType === 'rejected' ? 'active' : ''}
                onClick={() => setFilterType('rejected')}
              >
                已剔除
              </button>
            </div>
            <input
              type="text"
              className="search-input"
              placeholder="搜索券码、章节、渠道、备注..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="detail-toolbar">
          <label className="select-all">
            <input
              type="checkbox"
              checked={selectedIds.size === filteredDetails.length && filteredDetails.length > 0}
              onChange={toggleSelectAll}
            />
            <span>全选 ({selectedIds.size}/{filteredDetails.length})</span>
          </label>
          <div className="toolbar-actions">
            <button
              className="btn btn-sm btn-primary"
              onClick={handleBatchReview}
              disabled={selectedIds.size === 0}
            >
              批量复核
            </button>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table detail-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}></th>
                <th>券码</th>
                <th>作品</th>
                <th>章节</th>
                <th>渠道</th>
                <th>用户ID</th>
                <th>领取时间</th>
                <th>阅读时间</th>
                <th>系统标记</th>
                <th>复核状态</th>
                <th>备注</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredDetails.length === 0 ? (
                <tr>
                  <td colSpan={12} className="empty-row">
                    暂无数据
                  </td>
                </tr>
              ) : (
                filteredDetails.map((detail) => (
                  <tr key={detail.id} className={getRowClassName(detail)}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(detail.id)}
                        onChange={() => toggleSelect(detail.id)}
                      />
                    </td>
                    <td className="coupon-code">{detail.couponCode}</td>
                    <td>{detail.workName}</td>
                    <td>{detail.chapter}</td>
                    <td>{detail.channel}</td>
                    <td>{detail.userId}</td>
                    <td>{dayjs(detail.claimedAt).format('YYYY-MM-DD HH:mm')}</td>
                    <td>
                      {detail.readAt
                        ? dayjs(detail.readAt).format('YYYY-MM-DD HH:mm')
                        : '-'}
                    </td>
                    <td>
                      {detail.isDuplicate && (
                        <span className="status-tag status-warning">重复</span>
                      )}
                      {detail.isAbnormal && (
                        <span className="status-tag status-danger">异常</span>
                      )}
                      {!detail.isDuplicate && !detail.isAbnormal && (
                        <span className="status-tag status-success">正常</span>
                      )}
                    </td>
                    <td>
                      {detail.reviewStatus === 'pending' ? (
                        <span className="status-tag status-pending">待复核</span>
                      ) : detail.reviewStatus === 'approved' ? (
                        <span className="status-tag status-approved">通过</span>
                      ) : (
                        <span className="status-tag status-rejected">剔除</span>
                      )}
                    </td>
                    <td className="remark">
                      {detail.abnormalReason && !detail.reviewNote
                        ? detail.abnormalReason
                        : detail.reviewNote || '-'}
                    </td>
                    <td className="actions">
                      {(detail.isDuplicate ||
                        detail.isAbnormal ||
                        detail.reviewStatus === 'pending') && (
                        <button
                          className="btn-link"
                          onClick={() => handleSingleReview(detail)}
                        >
                          复核
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="detail-footer">
          <span>共 {filteredDetails.length} 条记录</span>
          <div className="legend">
            <span className="legend-item">
              <span className="legend-dot legend-normal"></span> 正常
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-pending"></span> 待复核
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-duplicate"></span> 重复领取
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-abnormal"></span> 异常记录
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-rejected"></span> 已剔除
            </span>
          </div>
        </div>
      </div>

      {importPreview && (
        <ImportPreview
          preview={importPreview}
          fileData={importFileData}
          projectId={selectedProjectId!}
          onConfirm={handleConfirmImport}
          onCancel={() => { setImportPreview(null); setImportFileData([]) }}
          onPreviewUpdate={setImportPreview}
        />
      )}

      {reviewModal && (
        <ReviewModal
          details={reviewModal.details}
          isBatch={reviewModal.isBatch}
          onConfirm={handleConfirmReview}
          onCancel={() => setReviewModal(null)}
        />
      )}

      {batchDetailBatchId && (
        <BatchDetailModal
          batchId={batchDetailBatchId}
          onClose={() => setBatchDetailBatchId(null)}
        />
      )}

      {showBatchCompare && selectedProjectId && (
        <BatchCompareModal
          projectId={selectedProjectId}
          onClose={() => setShowBatchCompare(false)}
        />
      )}
    </div>
  )
}
