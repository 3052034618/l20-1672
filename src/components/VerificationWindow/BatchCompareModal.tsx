import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { BatchCompareResult } from '../../types'
import dayjs from 'dayjs'

interface Props {
  projectId: string
  onClose: () => void
}

type CompareTab = 'overview' | 'added' | 'removed' | 'changed' | 'channel' | 'chapter'

export default function BatchCompareModal({ projectId, onClose }: Props) {
  const importBatches = useAppStore((s) => s.importBatches)
  const compareBatches = useAppStore((s) => s.compareBatches)

  const projectBatches = useMemo(
    () => importBatches.filter((b) => b.projectId === projectId && !b.revoked),
    [importBatches, projectId]
  )

  const [batchAId, setBatchAId] = useState<string>('')
  const [batchBId, setBatchBId] = useState<string>('')
  const [tab, setTab] = useState<CompareTab>('overview')

  const result: BatchCompareResult | null = useMemo(() => {
    if (!batchAId || !batchBId) return null
    return compareBatches(batchAId, batchBId)
  }, [batchAId, batchBId, compareBatches])

  const batchOptions = projectBatches.map((b) => ({
    id: b.id,
    label: `${b.fileName} (${dayjs(b.importedAt).format('MM-DD HH:mm')})`,
  }))

  const renderOverview = () => {
    if (!result) return null
    const { addedCodes, removedCodes, commonCodes, batchA, batchB } = result
    const statusChanged = commonCodes.filter((c) => c.statusChanged)
    return (
      <div className="compare-overview">
        <div className="compare-batch-info">
          <div className="compare-batch-card batch-a">
            <div className="compare-batch-label">批次 A</div>
            <div className="compare-batch-filename">{batchA.fileName}</div>
            <div className="compare-batch-meta">
              导入 {batchA.validRows} 条 · {dayjs(batchA.importedAt).format('YYYY-MM-DD HH:mm')}
            </div>
          </div>
          <div className="compare-vs">VS</div>
          <div className="compare-batch-card batch-b">
            <div className="compare-batch-label">批次 B</div>
            <div className="compare-batch-filename">{batchB.fileName}</div>
            <div className="compare-batch-meta">
              导入 {batchB.validRows} 条 · {dayjs(batchB.importedAt).format('YYYY-MM-DD HH:mm')}
            </div>
          </div>
        </div>

        <div className="compare-stats-cards">
          <div className="compare-stat added" onClick={() => setTab('added')}>
            <div className="compare-stat-value">+{addedCodes.length}</div>
            <div className="compare-stat-label">新增券码</div>
          </div>
          <div className="compare-stat removed" onClick={() => setTab('removed')}>
            <div className="compare-stat-value">-{removedCodes.length}</div>
            <div className="compare-stat-label">减少券码</div>
          </div>
          <div className="compare-stat common">
            <div className="compare-stat-value">{commonCodes.length}</div>
            <div className="compare-stat-label">共有券码</div>
          </div>
          <div className="compare-stat changed" onClick={() => setTab('changed')}>
            <div className="compare-stat-value">{statusChanged.length}</div>
            <div className="compare-stat-label">状态变化</div>
          </div>
        </div>
      </div>
    )
  }

  const renderDetailTable = (codes: any[], type: 'added' | 'removed' | 'changed') => {
    if (codes.length === 0) return <div className="empty-cell">暂无数据</div>
    return (
      <div className="batch-table-wrap">
        <table className="data-table data-table-sm">
          <thead>
            <tr>
              <th>券码</th>
              <th>章节</th>
              <th>渠道</th>
              <th>用户ID</th>
              {type === 'changed' && <th>状态变化</th>}
              <th>复核状态</th>
            </tr>
          </thead>
          <tbody>
            {codes.map((item: any) => {
              const d = type === 'added' ? item : type === 'removed' ? item : item.detailB
              const dA = type === 'changed' ? item.detailA : null
              return (
                <tr key={d.couponCode}>
                  <td className="code-col">{d.couponCode}</td>
                  <td>{d.chapter || '-'}</td>
                  <td>{d.channel || '-'}</td>
                  <td className="code-col">{d.userId || '-'}</td>
                  {type === 'changed' && dA && (
                    <td>
                      <span className="tag tag-warning">{dA.reviewStatus === 'pending' ? '待复核' : dA.reviewStatus === 'approved' ? '通过' : '剔除'}</span>
                      <span className="field-arrow">→</span>
                      <span className={`tag ${d.reviewStatus === 'approved' ? 'tag-success' : d.reviewStatus === 'rejected' ? 'tag-danger' : 'tag-review'}`}>
                        {d.reviewStatus === 'pending' ? '待复核' : d.reviewStatus === 'approved' ? '通过' : '剔除'}
                      </span>
                    </td>
                  )}
                  <td>
                    <span className={`tag ${d.reviewStatus === 'approved' ? 'tag-success' : d.reviewStatus === 'rejected' ? 'tag-danger' : 'tag-review'}`}>
                      {d.reviewStatus === 'pending' ? '待复核' : d.reviewStatus === 'approved' ? '通过' : '剔除'}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  const renderDiffTable = (
    data: Array<{ name: string; countA: number; countB: number; diff: number; amountDiff: number }>,
    label: string
  ) => {
    if (data.length === 0) return <div className="empty-cell">暂无差异</div>
    return (
      <div className="batch-table-wrap">
        <table className="data-table data-table-sm">
          <thead>
            <tr>
              <th>{label}</th>
              <th>批次A数量</th>
              <th>批次B数量</th>
              <th>差异</th>
              <th>差异金额</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td className="number">{row.countA}</td>
                <td className="number">{row.countB}</td>
                <td className={`number ${row.diff > 0 ? 'text-green' : row.diff < 0 ? 'text-red' : ''}`}>
                  {row.diff > 0 ? '+' : ''}{row.diff}
                </td>
                <td className={`number ${row.amountDiff > 0 ? 'text-green' : row.amountDiff < 0 ? 'text-red' : ''}`}>
                  {row.amountDiff > 0 ? '+' : ''}¥{row.amountDiff.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const tabs: Array<{ key: CompareTab; label: string }> = [
    { key: 'overview', label: '概览' },
    { key: 'added', label: '新增券码' },
    { key: 'removed', label: '减少券码' },
    { key: 'changed', label: '状态变化' },
    { key: 'channel', label: '渠道差异' },
    { key: 'chapter', label: '章节差异' },
  ]

  return (
    <div className="modal-mask">
      <div className="modal batch-detail-modal">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3 className="modal-title">批次对比</h3>
          </div>
          <button className="btn-icon-close" onClick={onClose}>×</button>
        </div>

        <div className="compare-selector">
          <div className="compare-select-group">
            <label className="form-label">批次 A</label>
            <select
              className="form-select"
              value={batchAId}
              onChange={(e) => setBatchAId(e.target.value)}
            >
              <option value="">选择批次...</option>
              {batchOptions
                .filter((b) => b.id !== batchBId)
                .map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
            </select>
          </div>
          <div className="compare-select-group">
            <label className="form-label">批次 B</label>
            <select
              className="form-select"
              value={batchBId}
              onChange={(e) => setBatchBId(e.target.value)}
            >
              <option value="">选择批次...</option>
              {batchOptions
                .filter((b) => b.id !== batchAId)
                .map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
            </select>
          </div>
        </div>

        {result && (
          <>
            <div className="filter-tab-bar">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  className={`filter-tab ${tab === t.key ? 'active' : ''}`}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="compare-content">
              {tab === 'overview' && renderOverview()}
              {tab === 'added' && renderDetailTable(result.addedCodes, 'added')}
              {tab === 'removed' && renderDetailTable(result.removedCodes, 'removed')}
              {tab === 'changed' && renderDetailTable(result.commonCodes.filter((c) => c.statusChanged), 'changed')}
              {tab === 'channel' && renderDiffTable(
                result.channelDiff.map((d) => ({ ...d, name: d.channel })),
                '渠道'
              )}
              {tab === 'chapter' && renderDiffTable(
                result.chapterDiff.map((d) => ({ ...d, name: d.chapter })),
                '章节'
              )}
            </div>
          </>
        )}

        {!result && (
          <div className="compare-placeholder">
            <p>请选择两个批次进行对比</p>
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-default" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  )
}
