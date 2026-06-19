import { useMemo, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { SettlementConfirmStatus } from '../../types'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'
import ProjectSettlementView from './ProjectSettlementView'

const couponTypeMap: Record<string, string> = {
  joint: '联名券包',
  single_work: '单作品促销券',
  new_work_first_read: '新作首读券',
}

const confirmStatusMap: Record<SettlementConfirmStatus, { label: string; cls: string }> = {
  unconfirmed: { label: '待确认', cls: 'confirm-unconfirmed' },
  platform_confirmed: { label: '平台已确认', cls: 'confirm-platform' },
  licensor_confirmed: { label: '版权方已确认', cls: 'confirm-licensor' },
  invoiced: { label: '已开票', cls: 'confirm-invoiced' },
  paid: { label: '已付款', cls: 'confirm-paid' },
}

type ConfirmFilter = 'all' | SettlementConfirmStatus

const confirmFilters: Array<{ key: ConfirmFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'unconfirmed', label: '待确认' },
  { key: 'platform_confirmed', label: '平台已确认' },
  { key: 'licensor_confirmed', label: '版权方已确认' },
  { key: 'invoiced', label: '已开票' },
  { key: 'paid', label: '已付款' },
]

export default function SettlementSummary() {
  const {
    generateSettlement,
    generateProjectSettlement,
    projects,
    selectedProjectId,
    setSelectedProjectId,
    markProjectSettled,
    canGenerateSettlement,
    couponDetails,
    importBatches,
  } = useAppStore()
  const [showPrint, setShowPrint] = useState(false)
  const [viewingProjectId, setViewingProjectId] = useState<string | null>(null)
  const [confirmFilter, setConfirmFilter] = useState<ConfirmFilter>('all')

  const settlement = useMemo(
    () => generateSettlement(),
    [generateSettlement, projects, couponDetails, importBatches]
  )

  const projectSettlement = useMemo(() => {
    if (!viewingProjectId) return null
    return generateProjectSettlement(viewingProjectId)
  }, [viewingProjectId, generateProjectSettlement, couponDetails, importBatches])

  const viewingProject = projects.find((p) => p.id === viewingProjectId)
  const viewingSettlementInfo = viewingProject?.settlement

  const filteredItems = useMemo(() => {
    if (confirmFilter === 'all') return settlement.items
    return settlement.items.filter((item) => item.confirmStatus === confirmFilter)
  }, [settlement.items, confirmFilter])

  const filteredTotals = useMemo(() => {
    return {
      coupons: filteredItems.reduce((s, i) => s + i.validCouponCount, 0),
      amount: filteredItems.reduce((s, i) => s + i.totalAmount, 0),
      count: filteredItems.length,
    }
  }, [filteredItems])

  const handleViewProject = (projectId: string) => {
    setViewingProjectId(projectId)
  }

  const handleMarkSettled = () => {
    if (!viewingProjectId) return
    if (confirm('确定将该项目标记为已结算吗？标记后不可撤销。')) {
      markProjectSettled(viewingProjectId)
      setViewingProjectId(null)
    }
  }

  const handleExportAll = () => {
    const exportData: any[] = []
    exportData.push({
      '作品名称': '',
      '授权方': '',
      '券包类型': '',
      '活动周期': '',
      '确认状态': '',
      '有效券数': '',
      '约定单价': '',
      '应结金额': '',
      '备注': '',
    })

    filteredItems.forEach((item) => {
      const statusLabel = confirmStatusMap[item.confirmStatus]?.label || '待确认'
      const settleNote: string[] = []
      settleNote.push(`通过${item.reviewApproved}张`)
      settleNote.push(`剔除${item.reviewRejected}张`)
      settleNote.push(`待复核${item.reviewPending || 0}张`)
      settleNote.push(`重复排除${item.duplicateExcluded}张`)
      if (item.settlement?.platformNote)
        settleNote.push(`平台备注:${item.settlement.platformNote}`)
      if (item.settlement?.licensorNote)
        settleNote.push(`授权方备注:${item.settlement.licensorNote}`)
      if (item.settlement?.invoiceNo)
        settleNote.push(`发票号:${item.settlement.invoiceNo}`)

      exportData.push({
        '作品名称': item.workName,
        '授权方': item.licensor,
        '券包类型': couponTypeMap[item.couponType],
        '活动周期': item.activityPeriod,
        '确认状态': statusLabel,
        '有效券数': item.validCouponCount,
        '约定单价': `¥${item.unitPrice.toFixed(2)}`,
        '应结金额': `¥${item.totalAmount.toFixed(2)}`,
        '备注': settleNote.join('；'),
      })
    })

    exportData.push({
      '作品名称': `合计（${filteredTotals.count}个项目）`,
      '授权方': '',
      '券包类型': '',
      '活动周期': '',
      '确认状态': '',
      '有效券数': filteredTotals.coupons,
      '约定单价': '',
      '应结金额': `¥${filteredTotals.amount.toFixed(2)}`,
      '备注': '',
    })

    const ws = XLSX.utils.json_to_sheet(exportData)
    ws['!cols'] = [
      { wch: 16 },
      { wch: 20 },
      { wch: 12 },
      { wch: 24 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 50 },
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '结算汇总')
    XLSX.writeFile(wb, `结算汇总清单_${dayjs().format('YYYYMMDD')}.xlsx`)
  }

  const handlePrint = () => {
    setShowPrint(true)
    setTimeout(() => {
      window.print()
      setShowPrint(false)
    }, 100)
  }

  const availableProjects = projects.filter(
    (p) => p.status === 'ended' || p.status === 'settled'
  )

  return (
    <div className={`settlement-summary ${showPrint ? 'print-mode' : ''}`}>
      {!showPrint && (
        <div className="page-header">
          <div>
            <h2>结算摘要</h2>
            <p className="subtitle">自动生成结算清单，支持按单个项目导出确认单</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-secondary" onClick={handlePrint}>
              打印预览
            </button>
            <button className="btn btn-primary" onClick={handleExportAll}>
              导出汇总清单
            </button>
          </div>
        </div>
      )}

      {!showPrint && (
        <div className="settlement-filter-bar">
          <span className="filter-label">确认状态筛选：</span>
          {confirmFilters.map((f) => {
            const itemCount =
              f.key === 'all'
                ? settlement.items.length
                : settlement.items.filter((i) => i.confirmStatus === f.key).length
            return (
              <button
                key={f.key}
                className={`filter-pill ${confirmFilter === f.key ? 'active' : ''}`}
                onClick={() => setConfirmFilter(f.key)}
              >
                {f.label}
                <span className="pill-count">{itemCount}</span>
              </button>
            )
          })}
          <span className="filter-summary">
            当前筛选：{filteredTotals.count} 个项目，共{' '}
            <strong>{filteredTotals.coupons.toLocaleString()}</strong> 张有效券，
            合计 <strong className="amount">¥{filteredTotals.amount.toFixed(2)}</strong>
          </span>
        </div>
      )}

      {!showPrint && availableProjects.length > 0 && (
        <div className="settlement-projects-section">
          <h3 className="section-title">项目结算快捷入口</h3>
          <div className="settlement-projects-grid">
            {availableProjects.map((project) => {
              const check = canGenerateSettlement(project.id)
              const item = settlement.items.find((i) => i.id === project.id)
              const confirmStatus = item?.confirmStatus || 'unconfirmed'
              const statusInfo = confirmStatusMap[confirmStatus]
              return (
                <div
                  key={project.id}
                  className={`settlement-project-card ${
                    selectedProjectId === project.id ? 'selected' : ''
                  } ${project.status === 'settled' ? 'is-settled' : ''}`}
                  onClick={() => setSelectedProjectId(project.id)}
                >
                  <div className="project-card-header">
                    <div className="project-card-title">{project.workName}</div>
                    {item && statusInfo && (
                      <span className={`confirm-badge ${statusInfo.cls}`}>
                        {statusInfo.label}
                      </span>
                    )}
                    {project.status === 'settled' && !item && (
                      <span className="status-badge status-settled">已结算</span>
                    )}
                  </div>
                  <div className="project-card-licensor">{project.licensor}</div>
                  <div className="project-card-meta">
                    <span>{couponTypeMap[project.couponType]}</span>
                    <span>·</span>
                    <span>
                      {project.activityStartDate} ~ {project.activityEndDate}
                    </span>
                  </div>
                  {item ? (
                    <>
                      <div className="project-card-amount">
                        <span className="amount-label">应结金额</span>
                        <span className="amount-value">
                          ¥{item.totalAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="project-card-sub-stats">
                        <span>
                          有效 <strong>{item.validCouponCount}</strong> 张
                        </span>
                        <span className="review-info">
                          通过{item.reviewApproved}
                          {item.reviewPending > 0 && (
                            <em className="pending-dot">/待处理{item.reviewPending}</em>
                          )}
                          /剔除{item.reviewRejected}
                        </span>
                      </div>
                      {(item.settlement?.platformNote ||
                        item.settlement?.licensorNote) && (
                        <div className="project-card-notes">
                          {item.settlement?.platformNote && (
                            <div className="note-line">
                              <span className="note-tag">平台</span>
                              {item.settlement.platformNote}
                            </div>
                          )}
                          {item.settlement?.licensorNote && (
                            <div className="note-line">
                              <span className="note-tag">授权</span>
                              {item.settlement.licensorNote}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="project-card-amount no-data">
                      <span className="amount-label">
                        {check.reason || '暂无结算数据'}
                      </span>
                    </div>
                  )}
                  <div
                    className="project-card-actions"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleViewProject(project.id)}
                      disabled={!check.can}
                    >
                      查看结算单
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="settlement-document">
        <div className="document-header">
          <h1>漫画券包合作结算清单</h1>
          <div className="document-meta">
            <span>生成日期：{dayjs(settlement.generatedAt).format('YYYY年MM月DD日')}</span>
            <span>单号：JS{dayjs().format('YYYYMMDDHHmmss')}</span>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="empty-settlement">
            <p>当前筛选条件下无结算项目</p>
          </div>
        ) : (
          <>
            <div className="settlement-table-wrapper">
              <table className="settlement-table">
                <thead>
                  <tr>
                    <th>序号</th>
                    <th>作品名称</th>
                    <th>授权方</th>
                    <th>券包类型</th>
                    <th>活动周期</th>
                    <th>确认状态</th>
                    <th>重复排除</th>
                    <th>异常排除</th>
                    <th>未阅读排除</th>
                    <th>复核待处理</th>
                    <th>复核通过</th>
                    <th>复核剔除</th>
                    <th>有效使用券数</th>
                    <th>约定单价</th>
                    <th>应结金额</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item, index) => {
                    const statusInfo = confirmStatusMap[item.confirmStatus]
                    return (
                      <tr key={item.id}>
                        <td>{index + 1}</td>
                        <td className="work-name">{item.workName}</td>
                        <td>{item.licensor}</td>
                        <td>{couponTypeMap[item.couponType]}</td>
                        <td>{item.activityPeriod}</td>
                        <td>
                          <span className={`confirm-badge-sm ${statusInfo?.cls || ''}`}>
                            {statusInfo?.label || '待确认'}
                          </span>
                        </td>
                        <td className="number excluded">{item.duplicateExcluded}</td>
                        <td className="number excluded">{item.abnormalExcluded}</td>
                        <td className="number excluded">{item.noReadExcluded}</td>
                        <td className="number pending">{item.reviewPending || 0}</td>
                        <td className="number approved">{item.reviewApproved}</td>
                        <td className="number rejected">{item.reviewRejected}</td>
                        <td className="number">
                          {item.validCouponCount.toLocaleString()}
                        </td>
                        <td className="number">¥{item.unitPrice.toFixed(2)}</td>
                        <td className="number amount">
                          ¥{item.totalAmount.toFixed(2)}
                        </td>
                        <td>
                          <button
                            className="btn-link"
                            onClick={() => handleViewProject(item.id)}
                          >
                            查看详情
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={12} className="total-label">
                      合计（{filteredTotals.count} 个项目）
                    </td>
                    <td className="number total">
                      {filteredTotals.coupons.toLocaleString()}
                    </td>
                    <td></td>
                    <td className="number total amount">
                      ¥{filteredTotals.amount.toFixed(2)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="settlement-remarks">
              <h4>结算说明</h4>
              <ul>
                <li>
                  <strong>有效使用券数</strong>
                  ：实际阅读 + 复核通过的异常/重复券 - 剔除记录 - 待复核的异常/重复券
                </li>
                <li>复核状态为"通过"的异常/重复券，经过人工认可后计入有效结算</li>
                <li>复核状态为"待复核"的异常/重复记录，默认不计入，需完成复核后自动更新</li>
                <li>复核状态为"剔除"的记录，一律排除在结算范围外</li>
                <li>应结金额 = 有效使用券数 × 约定单价</li>
                <li>本清单为对账参考，最终结算以双方确认为准</li>
                <li>如有异议，请在收到清单后3个工作日内提出</li>
              </ul>
            </div>

            <div className="settlement-signatures">
              <div className="signature-block">
                <p>平台方确认：</p>
                <div className="signature-line"></div>
                <p className="signature-label">签字/盖章</p>
              </div>
              <div className="signature-block">
                <p>版权方确认：</p>
                <div className="signature-line"></div>
                <p className="signature-label">签字/盖章</p>
              </div>
            </div>
          </>
        )}
      </div>

      {projectSettlement && (
        <ProjectSettlementView
          settlement={projectSettlement}
          settlementInfo={viewingSettlementInfo}
          onClose={() => setViewingProjectId(null)}
          onMarkSettled={
            viewingProject?.status !== 'settled' ? handleMarkSettled : undefined
          }
        />
      )}
    </div>
  )
}
