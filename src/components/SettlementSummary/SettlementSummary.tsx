import { useMemo, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'
import ProjectSettlementView from './ProjectSettlementView'

const couponTypeMap: Record<string, string> = {
  joint: '联名券包',
  single_work: '单作品促销券',
  new_work_first_read: '新作首读券',
}

export default function SettlementSummary() {
  const {
    generateSettlement,
    generateProjectSettlement,
    projects,
    selectedProjectId,
    setSelectedProjectId,
    markProjectSettled,
    canGenerateSettlement,
  } = useAppStore()
  const [showPrint, setShowPrint] = useState(false)
  const [viewingProjectId, setViewingProjectId] = useState<string | null>(null)

  const settlement = useMemo(() => generateSettlement(), [generateSettlement])

  const projectSettlement = useMemo(() => {
    if (!viewingProjectId) return null
    return generateProjectSettlement(viewingProjectId)
  }, [viewingProjectId, generateProjectSettlement])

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
    exportData.push({ '作品名称': '', '授权方': '', '券包类型': '', '活动周期': '', '有效券数': '', '约定单价': '', '应结金额': '', '备注': '' })

    settlement.items.forEach((item) => {
      exportData.push({
        '作品名称': item.workName,
        '授权方': item.licensor,
        '券包类型': couponTypeMap[item.couponType],
        '活动周期': item.activityPeriod,
        '有效券数': item.validCouponCount,
        '约定单价': `¥${item.unitPrice.toFixed(2)}`,
        '应结金额': `¥${item.totalAmount.toFixed(2)}`,
        '备注': `通过${item.reviewApproved}张/剔除${item.reviewRejected}张/重复排除${item.duplicateExcluded}张`,
      })
    })

    exportData.push({
      '作品名称': '合计',
      '授权方': '',
      '券包类型': '',
      '活动周期': '',
      '有效券数': settlement.totalValidCoupons,
      '约定单价': '',
      '应结金额': `¥${settlement.totalAmount.toFixed(2)}`,
      '备注': '',
    })

    const ws = XLSX.utils.json_to_sheet(exportData)
    ws['!cols'] = [
      { wch: 16 },
      { wch: 20 },
      { wch: 12 },
      { wch: 24 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 30 },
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
    (p) => (p.status === 'ended' || p.status === 'settled')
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

      {!showPrint && availableProjects.length > 0 && (
        <div className="settlement-projects-section">
          <h3 className="section-title">项目结算快捷入口</h3>
          <div className="settlement-projects-grid">
            {availableProjects.map((project) => {
              const check = canGenerateSettlement(project.id)
              const item = settlement.items.find((i) => i.id === project.id)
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
                    {project.status === 'settled' && (
                      <span className="status-badge status-settled">已结算</span>
                    )}
                  </div>
                  <div className="project-card-licensor">{project.licensor}</div>
                  <div className="project-card-meta">
                    <span>{couponTypeMap[project.couponType]}</span>
                    <span>·</span>
                    <span>{project.activityStartDate} ~ {project.activityEndDate}</span>
                  </div>
                  {item ? (
                    <div className="project-card-amount">
                      <span className="amount-label">应结金额</span>
                      <span className="amount-value">¥{item.totalAmount.toFixed(2)}</span>
                    </div>
                  ) : (
                    <div className="project-card-amount no-data">
                      <span className="amount-label">{check.reason || '暂无结算数据'}</span>
                    </div>
                  )}
                  <div className="project-card-actions" onClick={(e) => e.stopPropagation()}>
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

        {settlement.items.length === 0 ? (
          <div className="empty-settlement">
            <p>暂无已结束的合作项目可结算</p>
            {availableProjects.length > 0 && (
              <p className="hint">当前有 {availableProjects.length} 个已结束项目，但暂无有效阅读数据</p>
            )}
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
                    <th>重复排除</th>
                    <th>异常排除</th>
                    <th>未阅读排除</th>
                    <th>复核通过</th>
                    <th>复核剔除</th>
                    <th>有效使用券数</th>
                    <th>约定单价</th>
                    <th>应结金额</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {settlement.items.map((item, index) => (
                    <tr key={item.id}>
                      <td>{index + 1}</td>
                      <td className="work-name">{item.workName}</td>
                      <td>{item.licensor}</td>
                      <td>{couponTypeMap[item.couponType]}</td>
                      <td>{item.activityPeriod}</td>
                      <td className="number excluded">{item.duplicateExcluded}</td>
                      <td className="number excluded">{item.abnormalExcluded}</td>
                      <td className="number excluded">{item.noReadExcluded}</td>
                      <td className="number approved">{item.reviewApproved}</td>
                      <td className="number rejected">{item.reviewRejected}</td>
                      <td className="number">{item.validCouponCount.toLocaleString()}</td>
                      <td className="number">¥{item.unitPrice.toFixed(2)}</td>
                      <td className="number amount">¥{item.totalAmount.toFixed(2)}</td>
                      <td>
                        <button
                          className="btn-link"
                          onClick={() => handleViewProject(item.id)}
                        >
                          查看详情
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={10} className="total-label">合计</td>
                    <td className="number total">
                      {settlement.totalValidCoupons.toLocaleString()}
                    </td>
                    <td></td>
                    <td className="number total amount">
                      ¥{settlement.totalAmount.toFixed(2)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="settlement-remarks">
              <h4>结算说明</h4>
              <ul>
                <li>有效使用券数 = 实际阅读 + 非重复 + 非异常 + 复核状态非"剔除"的券码数量</li>
                <li>应结金额 = 有效使用券数 × 约定单价</li>
                <li>复核状态为"待复核"的异常/重复记录，默认按剔除处理，待复核完成后自动更新</li>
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
          onClose={() => setViewingProjectId(null)}
          onMarkSettled={
            projects.find((p) => p.id === viewingProjectId)?.status !== 'settled'
              ? handleMarkSettled
              : undefined
          }
        />
      )}
    </div>
  )
}
