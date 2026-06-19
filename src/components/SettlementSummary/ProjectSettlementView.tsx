import { useState } from 'react'
import type { ProjectSettlement, SettlementConfirmation, SettlementConfirmStatus } from '../../types'
import { useAppStore } from '../../store/useAppStore'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

const couponTypeMap: Record<string, string> = {
  joint: '联名券包',
  single_work: '单作品促销券',
  new_work_first_read: '新作首读券',
}

const statusTextMap: Record<SettlementConfirmStatus, string> = {
  unconfirmed: '待确认',
  platform_confirmed: '平台已确认',
  licensor_confirmed: '版权方已确认',
  invoiced: '已开票',
  paid: '已付款',
}

interface ProjectSettlementViewProps {
  settlement: ProjectSettlement
  settlementInfo?: SettlementConfirmation
  onClose: () => void
  onMarkSettled?: () => void
}

export default function ProjectSettlementView({
  settlement,
  settlementInfo,
  onClose,
  onMarkSettled,
}: ProjectSettlementViewProps) {
  const updateSettlementConfirmation = useAppStore((s) => s.updateSettlementConfirmation)
  const computeStatus = useAppStore((s) => s.computeCurrentSettlementStatus)

  const [showPlatformConfirm, setShowPlatformConfirm] = useState(false)
  const [showLicensorConfirm, setShowLicensorConfirm] = useState(false)
  const [showInvoice, setShowInvoice] = useState(false)
  const [platformConfirmedBy, setPlatformConfirmedBy] = useState(
    settlementInfo?.platformConfirmedBy || ''
  )
  const [platformNote, setPlatformNote] = useState(settlementInfo?.platformNote || '')
  const [licensorConfirmedBy, setLicensorConfirmedBy] = useState(
    settlementInfo?.licensorConfirmedBy || ''
  )
  const [licensorNote, setLicensorNote] = useState(settlementInfo?.licensorNote || '')
  const [invoiceNo, setInvoiceNo] = useState(settlementInfo?.invoiceNo || '')

  const currentStatus = settlementInfo
    ? computeStatus(settlementInfo)
    : 'unconfirmed'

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
    exportData.push({ '项目': '重复领取排除（含待复核/剔除）', '内容': settlement.duplicateExcluded })
    exportData.push({ '项目': '异常记录排除（含待复核/剔除）', '内容': settlement.abnormalExcluded })
    exportData.push({ '项目': '未阅读排除', '内容': settlement.noReadExcluded })
    exportData.push({ '项目': '复核待处理', '内容': settlement.reviewPending })
    exportData.push({ '项目': '复核通过', '内容': settlement.reviewApproved })
    exportData.push({ '项目': '复核剔除', '内容': settlement.reviewRejected })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 结算汇总 ——', '内容': '' })
    exportData.push({ '项目': '有效使用券数', '内容': settlement.validCouponCount })
    exportData.push({ '项目': '应结金额', '内容': `¥${settlement.totalAmount.toFixed(2)}` })
    exportData.push({ '项目': '', '内容': '' })

    exportData.push({ '项目': '—— 结算确认状态 ——', '内容': '' })
    exportData.push({ '项目': '当前状态', '内容': statusTextMap[currentStatus] })
    exportData.push({ '项目': '平台确认', '内容': settlementInfo?.platformConfirmed ? '已确认' : '未确认' })
    if (settlementInfo?.platformConfirmed) {
      exportData.push({ '项目': '平台确认时间', '内容': settlementInfo.platformConfirmedAt ? dayjs(settlementInfo.platformConfirmedAt).format('YYYY-MM-DD HH:mm') : '' })
      exportData.push({ '项目': '平台确认人', '内容': settlementInfo.platformConfirmedBy || '' })
      if (settlementInfo.platformNote) exportData.push({ '项目': '平台备注', '内容': settlementInfo.platformNote })
    }
    exportData.push({ '项目': '版权方确认', '内容': settlementInfo?.licensorConfirmed ? '已确认' : '未确认' })
    if (settlementInfo?.licensorConfirmed) {
      exportData.push({ '项目': '版权方确认时间', '内容': settlementInfo.licensorConfirmedAt ? dayjs(settlementInfo.licensorConfirmedAt).format('YYYY-MM-DD HH:mm') : '' })
      exportData.push({ '项目': '版权方确认人', '内容': settlementInfo.licensorConfirmedBy || '' })
      if (settlementInfo.licensorNote) exportData.push({ '项目': '授权方备注', '内容': settlementInfo.licensorNote })
    }
    exportData.push({ '项目': '开票状态', '内容': settlementInfo?.invoiced ? `已开票（${settlementInfo.invoiceNo || ''}）` : '未开票' })
    exportData.push({ '项目': '付款状态', '内容': settlementInfo?.paid ? '已付款' : '未付款' })
    exportData.push({ '项目': '', '内容': '' })

    if (settlementInfo?.timeline && settlementInfo.timeline.length > 0) {
      exportData.push({ '项目': '—— 操作时间线 ——', '内容': '' })
      settlementInfo.timeline.forEach((evt) => {
        exportData.push({
          '项目': `${dayjs(evt.time).format('YYYY-MM-DD HH:mm')} ${evt.action}`,
          '内容': [
            evt.operator ? `操作人:${evt.operator}` : '',
            evt.note ? `备注:${evt.note}` : '',
            evt.amount !== undefined ? `金额:¥${evt.amount.toFixed(2)}` : '',
          ].filter(Boolean).join(' | '),
        })
      })
      exportData.push({ '项目': '', '内容': '' })
    }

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
    ws['!cols'] = [{ wch: 22 }, { wch: 55 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '结算确认单')

    const fileName = `${settlement.workName}_结算确认单_${dayjs().format('YYYYMMDD')}.xlsx`
    XLSX.writeFile(wb, fileName)
  }

  const handlePrint = () => {
    window.print()
  }

  const doPlatformConfirm = () => {
    if (!platformConfirmedBy.trim()) {
      alert('请填写平台确认人')
      return
    }
    updateSettlementConfirmation(settlement.projectId, {
      action: 'platform_confirm',
      note: platformNote.trim() || undefined,
      by: platformConfirmedBy.trim(),
    })
    setShowPlatformConfirm(false)
  }

  const doLicensorConfirm = () => {
    if (!licensorConfirmedBy.trim()) {
      alert('请填写版权方确认人')
      return
    }
    updateSettlementConfirmation(settlement.projectId, {
      action: 'licensor_confirm',
      note: licensorNote.trim() || undefined,
      by: licensorConfirmedBy.trim(),
    })
    setShowLicensorConfirm(false)
  }

  const doInvoice = () => {
    updateSettlementConfirmation(settlement.projectId, {
      action: 'invoice',
      invoiceNo: invoiceNo.trim() || undefined,
    })
    setShowInvoice(false)
  }

  const doPay = () => {
    if (confirm('确认标记本项目结算为已付款？')) {
      updateSettlementConfirmation(settlement.projectId, { action: 'pay' })
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal settlement-detail-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header settlement-detail-header">
          <div className="settlement-header-left">
            <h3>项目结算确认单</h3>
            <span className={`settlement-status-pill status-${currentStatus}`}>
              {statusTextMap[currentStatus]}
            </span>
          </div>
          <div className="header-actions">
            <button className="btn btn-secondary" onClick={handlePrint}>
              打印
            </button>
            <button className="btn btn-secondary" onClick={handleExport}>
              导出 Excel
            </button>
            {!settlementInfo?.platformConfirmed && (
              <button className="btn btn-primary" onClick={() => setShowPlatformConfirm(true)}>
                平台确认
              </button>
            )}
            {settlementInfo?.platformConfirmed && !settlementInfo?.licensorConfirmed && (
              <button className="btn btn-primary" onClick={() => setShowLicensorConfirm(true)}>
                版权方确认
              </button>
            )}
            {settlementInfo?.licensorConfirmed && !settlementInfo?.invoiced && (
              <button className="btn btn-primary btn-orange" onClick={() => setShowInvoice(true)}>
                登记开票
              </button>
            )}
            {settlementInfo?.invoiced && !settlementInfo?.paid && (
              <button className="btn btn-primary btn-green" onClick={doPay}>
                标记已付款
              </button>
            )}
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

        <div className="settlement-progress">
          <div className={`progress-step ${currentStatus !== 'unconfirmed' ? 'done' : ''} active-first`}>
            <div className="step-dot">1</div>
            <div className="step-label">平台确认</div>
          </div>
          <div className={`progress-line ${settlementInfo?.platformConfirmed ? 'done' : ''}`} />
          <div className={`progress-step ${settlementInfo?.platformConfirmed ? 'done' : ''}`}>
            <div className="step-dot">2</div>
            <div className="step-label">版权方确认</div>
          </div>
          <div className={`progress-line ${settlementInfo?.licensorConfirmed ? 'done' : ''}`} />
          <div className={`progress-step ${settlementInfo?.licensorConfirmed ? 'done' : ''}`}>
            <div className="step-dot">3</div>
            <div className="step-label">开票</div>
          </div>
          <div className={`progress-line ${settlementInfo?.invoiced ? 'done' : ''}`} />
          <div className={`progress-step ${settlementInfo?.invoiced ? 'done' : ''}`}>
            <div className="step-dot">4</div>
            <div className="step-label">付款</div>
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

            {(settlementInfo?.platformConfirmed ||
              settlementInfo?.licensorConfirmed ||
              settlementInfo?.invoiced) && (
              <div className="settlement-confirm-section">
                <h4>确认记录</h4>
                <div className="confirm-record-list">
                  {settlementInfo?.platformConfirmed && (
                    <div className="confirm-record platform">
                      <div className="confirm-record-header">
                        <span className="confirm-type">✓ 平台商务确认</span>
                        <span className="confirm-time">
                          {settlementInfo.platformConfirmedAt
                            ? dayjs(settlementInfo.platformConfirmedAt).format('YYYY-MM-DD HH:mm')
                            : ''}
                        </span>
                      </div>
                      <div className="confirm-record-detail">
                        <span>确认人：{settlementInfo.platformConfirmedBy || '-'}</span>
                        {settlementInfo.platformNote && <span>备注：{settlementInfo.platformNote}</span>}
                      </div>
                    </div>
                  )}
                  {settlementInfo?.licensorConfirmed && (
                    <div className="confirm-record licensor">
                      <div className="confirm-record-header">
                        <span className="confirm-type">✓ 版权方确认</span>
                        <span className="confirm-time">
                          {settlementInfo.licensorConfirmedAt
                            ? dayjs(settlementInfo.licensorConfirmedAt).format('YYYY-MM-DD HH:mm')
                            : ''}
                        </span>
                      </div>
                      <div className="confirm-record-detail">
                        <span>确认人：{settlementInfo.licensorConfirmedBy || '-'}</span>
                        {settlementInfo.licensorNote && <span>备注：{settlementInfo.licensorNote}</span>}
                      </div>
                    </div>
                  )}
                  {settlementInfo?.invoiced && (
                    <div className="confirm-record invoice">
                      <div className="confirm-record-header">
                        <span className="confirm-type">✓ 已开票</span>
                        <span className="confirm-time">
                          {settlementInfo.invoicedAt
                            ? dayjs(settlementInfo.invoicedAt).format('YYYY-MM-DD HH:mm')
                            : ''}
                        </span>
                      </div>
                      <div className="confirm-record-detail">
                        {settlementInfo.invoiceNo && <span>发票号：{settlementInfo.invoiceNo}</span>}
                      </div>
                    </div>
                  )}
                  {settlementInfo?.paid && (
                    <div className="confirm-record paid">
                      <div className="confirm-record-header">
                        <span className="confirm-type">✓ 已付款</span>
                        <span className="confirm-time">
                          {settlementInfo.paidAt
                            ? dayjs(settlementInfo.paidAt).format('YYYY-MM-DD HH:mm')
                            : ''}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {settlementInfo?.timeline && settlementInfo.timeline.length > 0 && (
              <div className="settlement-confirm-section">
                <h4>操作时间线</h4>
                <div className="timeline-list">
                  {settlementInfo.timeline.map((evt, idx) => (
                    <div key={idx} className="timeline-item">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <div className="timeline-header">
                          <span className="timeline-action">{evt.action}</span>
                          <span className="timeline-time">
                            {dayjs(evt.time).format('YYYY-MM-DD HH:mm')}
                          </span>
                        </div>
                        <div className="timeline-detail">
                          {evt.operator && <span>操作人：{evt.operator}</span>}
                          {evt.note && <span>备注：{evt.note}</span>}
                          {evt.amount !== undefined && (
                            <span>当时金额：¥{evt.amount.toFixed(2)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
                <div className="signature-line">
                  {settlementInfo?.platformConfirmed && (
                    <span className="signature-filled">
                      {settlementInfo.platformConfirmedBy || ''}
                      {settlementInfo.platformConfirmedAt
                        ? ` · ${dayjs(settlementInfo.platformConfirmedAt).format('YYYY-MM-DD')}`
                        : ''}
                    </span>
                  )}
                </div>
                <p className="signature-label">签字/盖章</p>
              </div>
              <div className="signature-block">
                <p>版权方确认：</p>
                <div className="signature-line">
                  {settlementInfo?.licensorConfirmed && (
                    <span className="signature-filled">
                      {settlementInfo.licensorConfirmedBy || ''}
                      {settlementInfo.licensorConfirmedAt
                        ? ` · ${dayjs(settlementInfo.licensorConfirmedAt).format('YYYY-MM-DD')}`
                        : ''}
                    </span>
                  )}
                </div>
                <p className="signature-label">签字/盖章</p>
              </div>
            </div>
          </div>
        </div>

        {showPlatformConfirm && (
          <div className="modal-overlay inner-overlay" onClick={() => setShowPlatformConfirm(false)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">平台商务确认</h3>
              </div>
              <div className="modal-body">
                <p>请确认以下项目的结算数据已经核验无误：</p>
                <p className="confirm-strong">
                  {settlement.workName} — {settlement.licensor}
                </p>
                <p>
                  有效券数：<strong>{settlement.validCouponCount}</strong> 张，
                  应结金额：<strong className="amount">¥{settlement.totalAmount.toFixed(2)}</strong>
                </p>
                <div className="form-group">
                  <label className="form-label">平台确认人</label>
                  <input
                    className="form-input"
                    value={platformConfirmedBy}
                    onChange={(e) => setPlatformConfirmedBy(e.target.value)}
                    placeholder="如：商务-张三"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">确认备注（可选）</label>
                  <textarea
                    className="form-textarea"
                    value={platformNote}
                    onChange={(e) => setPlatformNote(e.target.value)}
                    placeholder="如：数据已核对无误，券码使用真实有效"
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-default" onClick={() => setShowPlatformConfirm(false)}>
                  取消
                </button>
                <button className="btn btn-primary" onClick={doPlatformConfirm}>
                  确认
                </button>
              </div>
            </div>
          </div>
        )}

        {showLicensorConfirm && (
          <div className="modal-overlay inner-overlay" onClick={() => setShowLicensorConfirm(false)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">版权方确认登记</h3>
              </div>
              <div className="modal-body">
                <p>登记版权方的确认信息：</p>
                <div className="form-group">
                  <label className="form-label">版权方确认人</label>
                  <input
                    className="form-input"
                    value={licensorConfirmedBy}
                    onChange={(e) => setLicensorConfirmedBy(e.target.value)}
                    placeholder="如：某某文化-王经理"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">版权方备注（可选）</label>
                  <textarea
                    className="form-textarea"
                    value={licensorNote}
                    onChange={(e) => setLicensorNote(e.target.value)}
                    placeholder="如：已核对确认，结算金额无误"
                    rows={2}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-default" onClick={() => setShowLicensorConfirm(false)}>
                  取消
                </button>
                <button className="btn btn-primary" onClick={doLicensorConfirm}>
                  登记确认
                </button>
              </div>
            </div>
          </div>
        )}

        {showInvoice && (
          <div className="modal-overlay inner-overlay" onClick={() => setShowInvoice(false)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">登记开票信息</h3>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">发票编号</label>
                  <input
                    className="form-input"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    placeholder="如：FP-2026-0620-0001"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-default" onClick={() => setShowInvoice(false)}>
                  取消
                </button>
                <button className="btn btn-primary" onClick={doInvoice}>
                  登记
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
