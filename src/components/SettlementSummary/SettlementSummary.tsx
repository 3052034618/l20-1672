import { useMemo, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

const couponTypeMap: Record<string, string> = {
  joint: '联名券包',
  single_work: '单作品促销券',
  new_work_first_read: '新作首读券',
}

export default function SettlementSummary() {
  const { generateSettlement, projects } = useAppStore()
  const [showPrint, setShowPrint] = useState(false)

  const settlement = useMemo(() => generateSettlement(), [generateSettlement])

  const handleExport = () => {
    const exportData = settlement.items.map((item) => ({
      '作品名称': item.workName,
      '授权方': item.licensor,
      '券包类型': couponTypeMap[item.couponType],
      '活动周期': item.activityPeriod,
      '有效使用券数': item.validCouponCount,
      '约定单价(元)': item.unitPrice.toFixed(2),
      '应结金额(元)': item.totalAmount.toFixed(2),
    }))

    exportData.push({
      '作品名称': '合计',
      '授权方': '',
      '券包类型': '',
      '活动周期': '',
      '有效使用券数': settlement.totalValidCoupons,
      '约定单价(元)': '',
      '应结金额(元)': settlement.totalAmount.toFixed(2),
    } as any)

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '结算清单')
    XLSX.writeFile(wb, `结算清单_${dayjs().format('YYYYMMDD')}.xlsx`)
  }

  const handlePrint = () => {
    setShowPrint(true)
    setTimeout(() => {
      window.print()
      setShowPrint(false)
    }, 100)
  }

  const pendingProjects = projects.filter((p) => p.status === 'pending' || p.status === 'ongoing')

  return (
    <div className={`settlement-summary ${showPrint ? 'print-mode' : ''}`}>
      {!showPrint && (
        <div className="page-header">
          <div>
            <h2>结算摘要</h2>
            <p className="subtitle">自动生成结算清单，便于版权方确认</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-secondary" onClick={handlePrint}>
              打印预览
            </button>
            <button className="btn btn-primary" onClick={handleExport}>
              导出 Excel
            </button>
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
            {pendingProjects.length > 0 && (
              <p className="hint">当前有 {pendingProjects.length} 个项目进行中或待开始</p>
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
                    <th>有效使用券数</th>
                    <th>约定单价</th>
                    <th>应结金额</th>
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
                      <td className="number">{item.validCouponCount.toLocaleString()}</td>
                      <td className="number">¥{item.unitPrice.toFixed(2)}</td>
                      <td className="number amount">¥{item.totalAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5} className="total-label">合计</td>
                    <td className="number total">
                      {settlement.totalValidCoupons.toLocaleString()}
                    </td>
                    <td></td>
                    <td className="number total amount">
                      ¥{settlement.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="settlement-remarks">
              <h4>结算说明</h4>
              <ul>
                <li>有效使用券数 = 实际阅读且非重复、非异常的券码数量</li>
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
    </div>
  )
}
