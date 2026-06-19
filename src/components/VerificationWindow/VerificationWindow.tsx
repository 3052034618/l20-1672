import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { CouponDetail } from '../../types'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

type ViewMode = 'work' | 'chapter' | 'channel'
type FilterType = 'all' | 'abnormal' | 'duplicate' | 'normal'

export default function VerificationWindow() {
  const {
    projects,
    couponDetails,
    selectedProjectId,
    setSelectedProjectId,
    getVerificationStats,
    importCouponDetails,
  } = useAppStore()

  const [viewMode, setViewMode] = useState<ViewMode>('work')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [searchTerm, setSearchTerm] = useState('')

  const selectedProject = projects.find((p) => p.id === selectedProjectId)
  const projectDetails = useMemo(
    () => couponDetails.filter((d) => d.projectId === selectedProjectId),
    [couponDetails, selectedProjectId]
  )

  const stats = useMemo(() => {
    if (!selectedProjectId) return null
    return getVerificationStats(selectedProjectId)
  }, [selectedProjectId, getVerificationStats])

  const filteredDetails = useMemo(() => {
    let filtered = [...projectDetails]

    if (filterType === 'abnormal') {
      filtered = filtered.filter((d) => d.isAbnormal)
    } else if (filterType === 'duplicate') {
      filtered = filtered.filter((d) => d.isDuplicate)
    } else if (filterType === 'normal') {
      filtered = filtered.filter((d) => !d.isAbnormal && !d.isDuplicate)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (d) =>
          d.couponCode.toLowerCase().includes(term) ||
          d.chapter.toLowerCase().includes(term) ||
          d.channel.toLowerCase().includes(term) ||
          d.userId.toLowerCase().includes(term)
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

          const details: Omit<CouponDetail, 'id'>[] = jsonData.map((row) => ({
            projectId: selectedProjectId,
            couponCode: row['券码'] || row['couponCode'] || '',
            workName: row['作品'] || row['workName'] || selectedProject?.workName || '',
            chapter: row['章节'] || row['chapter'] || '',
            channel: row['渠道'] || row['channel'] || '',
            claimedAt: row['领取时间'] || row['claimedAt'] || new Date().toISOString(),
            readAt: row['阅读时间'] || row['readAt'] || null,
            userId: row['用户ID'] || row['userId'] || '',
            isDuplicate: false,
            isAbnormal: false,
          }))

          importCouponDetails(details)
          alert(`成功导入 ${details.length} 条券码记录`)
        }
        reader.readAsBinaryString(file)
      }
      input.click()
    } catch (error) {
      alert('导入失败，请检查文件格式')
    }
  }

  const getRowClassName = (detail: CouponDetail) => {
    if (detail.isAbnormal) return 'row-abnormal'
    if (detail.isDuplicate) return 'row-duplicate'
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
      </div>
    )
  }

  const renderGroupStats = () => {
    if (!stats) return null

    let data: Record<string, { claimed: number; read: number }> = {}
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
                  转化率: {value.claimed > 0 ? ((value.read / value.claimed) * 100).toFixed(1) : 0}%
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
          <p>请从左侧项目列表选择一个项目进行核验</p>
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
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.workName}
              </option>
            ))}
          </select>
        </div>
      </div>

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
            </div>
            <input
              type="text"
              className="search-input"
              placeholder="搜索券码、章节、渠道..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="table-container">
          <table className="data-table detail-table">
            <thead>
              <tr>
                <th>券码</th>
                <th>作品</th>
                <th>章节</th>
                <th>渠道</th>
                <th>用户ID</th>
                <th>领取时间</th>
                <th>阅读时间</th>
                <th>状态</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {filteredDetails.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-row">
                    暂无数据
                  </td>
                </tr>
              ) : (
                filteredDetails.map((detail) => (
                  <tr key={detail.id} className={getRowClassName(detail)}>
                    <td className="coupon-code">{detail.couponCode}</td>
                    <td>{detail.workName}</td>
                    <td>{detail.chapter}</td>
                    <td>{detail.channel}</td>
                    <td>{detail.userId}</td>
                    <td>{dayjs(detail.claimedAt).format('YYYY-MM-DD HH:mm')}</td>
                    <td>{detail.readAt ? dayjs(detail.readAt).format('YYYY-MM-DD HH:mm') : '-'}</td>
                    <td>
                      {detail.isAbnormal ? (
                        <span className="status-tag status-danger">异常</span>
                      ) : detail.isDuplicate ? (
                        <span className="status-tag status-warning">重复</span>
                      ) : detail.readAt ? (
                        <span className="status-tag status-success">已阅读</span>
                      ) : (
                        <span className="status-tag status-info">待阅读</span>
                      )}
                    </td>
                    <td className="remark">{detail.abnormalReason || '-'}</td>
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
              <span className="legend-dot legend-duplicate"></span> 重复领取
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-abnormal"></span> 异常记录
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
