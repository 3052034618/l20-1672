import type { ProjectSettlement } from '../../types'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

const couponTypeMap: Record<string, string> = {
  joint: '联名券包',
  single_work: '单作品促销券',
  new_work_first_read: '新作首读券',
}

interface ProjectSettlementViewProps {
  settlement: ProjectSettlement
  onClose: () => void
  onMarkSettled?: () => void
}

export default function ProjectSettlementView({
  settlement,
  onClose,
  onMarkSettled,
}: ProjectSettlementViewProps) {
  const handleExport = () => {
    const exportData: any[] = []

    exportData.push({ '项目': '', '内容': '' })
    exportData.push({ '项目': '结算单号', '内容': settlement.settlementNo })
    exportData.push({ '项目': '生成日期', '内容': dayjs(settlement.generatedAt).format('YYYY年MM月DD日') })
    exportData.push({ '项目': '作品名称', '内容': settlement.workName })
    exportData.push({ '项目': '授权方', '内容': settlement.licensor })
    exportData.push({ '项目': '券包类型', '内容': couponTypeMap[settlement.couponType] })
    exportData.push({ '项目': '活动周期', '内容': settlement.activityPeriod })
    exportData.push({ '项目': '约定单价', '内容': `¥${settlement.unitPrice.toFixed(2)}` })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 数据明细 ——', '内容': '' })
    exportData.push({ '项目': '总导入记录数', '内容': settlement.totalImported })
    exportData.push({ '项目': '重复领取排除', '内容': settlement.duplicateExcluded })
    exportData.push({ '项目': '异常记录排除', '内容': settlement.abnormalExcluded })
    exportData.push({ '项目': '未阅读排除', '内容': settlement.noReadExcluded })
    exportData.push({ '项目': '复核待处理', '内容': settlement.reviewPending })
    exportData.push({ '项目': '复核通过', '内容': settlement.reviewApproved })
    exportData.push({ '项目': '复核剔除', '内容': settlement.reviewRejected })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 结算汇总 ——', '内容': '' })
    exportData.push({ '项目': '有效使用券数', '内容': settlement.validCouponCount })
    exportData.push({ '项目': '应结金额', '内容': `¥${settlement.totalAmount.toFixed(2)}` })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 按渠道分布 ——', '内容': '' })
    exportData.push({ '项目': '渠道', '内容': '领取数 / 有效数 / 金额' })
    settlement.channelBreakdown.forEach((ch) => {
      exportData.push({
        '项目': ch.channel,
        '内容': `${ch.claimed} / ${ch.valid} / ¥${ch.amount.toFixed(2)}`,
      })
    })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 按章节分布 ——', '内容': '' })
    exportData.push({ '项目': '章节', '内容': '领取数 / 有效数 / 金额' })
    settlement.chapterBreakdown.forEach((cp) => {
      exportData.push({
        '项目': cp.chapter,
        '内容': `${cp.claimed} / ${cp.valid} / ¥${cp.amount.toFixed(2)}`,
      })
    })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 复核口径 ——', '内容': '' })
    settlement.reviewCriteria.forEach((criteria, idx) => {
      exportData.push({ '项目': `${idx + 1}.`, '内容': criteria })
    })

    const ws = XLSX.utils.json_to_sheet(exportData, { header: ['项目', '内容'] })
    ws['!cols'] = [{ wch: 20 }, { wch: 50 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '结算确认单')

    const fileName = `${settlement.workName}_结算确认单_${dayjs().format('YYYYMMDD')}.xlsx`
    XLSX.writeFile(wb, fileName)
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal settlement-detail-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header settlement-detail-header">
          <h3>项目结算确认单</h3>
          <div className="header-actions">
            <button className="btn btn-secondary" onClick={handlePrint}>
              打印
            </button>
            <button className="btn btn-secondary" onClick={handleExport}>
              导出 Excel
            </button>
            {onMarkSettled && (
              <button className="btn btn-primary" onClick={onMarkSettled}>
                标记已结算
              </button>
            )}
            <button className="modal-close" onClick={onClose}>
              ×
            </button>
          </div>
        </div>

        <div className="modal-body settlement-detail-body">
          <div className="settlement-document">
            <div className="document-header">
              <h1>漫画券包合作结算确认单</h1>
              <div className="document-meta">
                <span>单号：{settlement.settlementNo}</span>
                <span>生成日期：{dayjs(settlement.generatedAt).format('YYYY年MM月DD日')}</span>
              </div>
            </div>

            <div className="settlement-info-grid">
              <div className="settlement-info-item">
                <span className="info-label">作品名称</span>
                <span className="info-value strong">{settlement.workName}</span>
              </div>
              <div className="settlement-info-item">
                <span className="info-label">授权方</span>
                <span className="info-value">{settlement.licensor}</span>
              </div>
              <div className="settlement-info-item">
                <span className="info-label">券包类型</span>
                <span className="info-value">{couponTypeMap[settlement.couponType]}</span>
              </div>
              <div className="settlement-info-item">
                <span className="info-label">活动周期</span>
                <span className="info-value">{settlement.activityPeriod}</span>
              </div>
              <div className="settlement-info-item">
                <span className="info-label">约定单价</span>
                <span className="info-value">¥{settlement.unitPrice.toFixed(2)} / 张</span>
              </div>
            </div>

            <div className="settlement-data-section">
              <h4>数据明细</h4>
              <div className="settlement-data-grid">
                <div className="settlement-data-item">
                  <span className="data-label">总导入记录</span>
                  <span className="data-value">{settlement.totalImported.toLocaleString()}</span>
                </div>
                <div className="settlement-data-item excluded">
                  <span className="data-label">重复领取排除</span>
                  <span className="data-value">-{settlement.duplicateExcluded}</span>
                </div>
                <div className="settlement-data-item excluded">
                  <span className="data-label">异常记录排除</span>
                  <span className="data-value">-{settlement.abnormalExcluded}</span>
                </div>
                <div className="settlement-data-item excluded">
                  <span className="data-label">未阅读排除</span>
                  <span className="data-value">-{settlement.noReadExcluded}</span>
                </div>
                <div className="settlement-data-item pending">
                  <span className="data-label">复核待处理</span>
                  <span className="data-value">{settlement.reviewPending}</span>
                </div>
                <div className="settlement-data-item approved">
                  <span className="data-label">复核通过</span>
                  <span className="data-value">{settlement.reviewApproved}</span>
                </div>
                <div className="settlement-data-item rejected">
                  <span className="data-label">复核剔除</span>
                  <span className="data-value">-{settlement.reviewRejected}</span>
                </div>
              </div>
            </div>

            <div className="settlement-total-section">
              <div className="settlement-total-row">
                <span className="total-label">有效使用券数</span>
                <span className="total-value">
                  {settlement.validCouponCount.toLocaleString()} 张
                </span>
              </div>
              <div className="settlement-total-row final">
                <span className="total-label">应结金额</span>
                <span className="total-value amount">
                  ¥{settlement.totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="settlement-breakdown-section">
              <h4>按渠道分布</h4>
              <table className="breakdown-table">
                <thead>
                  <tr>
                    <th>渠道</th>
                    <th className="number">领取数</th>
                    <th className="number">有效数</th>
                    <th className="number">金额</th>
                  </tr>
                </thead>
                <tbody>
                  {settlement.channelBreakdown.map((ch) => (
                    <tr key={ch.channel}>
                      <td>{ch.channel}</td>
                      <td className="number">{ch.claimed.toLocaleString()}</td>
                      <td className="number">{ch.valid.toLocaleString()}</td>
                      <td className="number">¥{ch.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="settlement-breakdown-section">
              <h4>按章节分布</h4>
              <table className="breakdown-table">
                <thead>
                  <tr>
                    <th>章节</th>
                    <th className="number">领取数</th>
                    <th className="number">有效数</th>
                    <th className="number">金额</th>
                  </tr>
                </thead>
                <tbody>
                  {settlement.chapterBreakdown.map((cp) => (
                    <tr key={cp.chapter}>
                      <td>{cp.chapter}</td>
                      <td className="number">{cp.claimed.toLocaleString()}</td>
                      <td className="number">{cp.valid.toLocaleString()}</td>
                      <td className="number">¥{cp.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="settlement-remarks">
              <h4>复核口径</h4>
              <ol>
                {settlement.reviewCriteria.map((criteria, idx) => (
                  <li key={idx}>{criteria}</li>
                ))}
              </ol>
            </div>

            <div className="settlement-signatures">
              <div className="signature-block">
                <p>平台商务确认：</p>
                <div className="signature-line"></div>
                <p className="signature-label">签字/盖章</p>
              </div>
              <div className="signature-block">
                <p>版权方确认：</p>
                <div className="signature-line"></div>
                <p className="signature-label">签字/盖章</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
