import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'
import ProjectForm from './ProjectForm'
import type { Project } from '../../types'
import dayjs from 'dayjs'

const statusMap: Record<Project['status'], { label: string; className: string }> = {
  pending: { label: '待开始', className: 'status-pending' },
  ongoing: { label: '进行中', className: 'status-ongoing' },
  ended: { label: '已结束', className: 'status-ended' },
  settled: { label: '已结算', className: 'status-settled' },
}

const couponTypeMap: Record<Project['couponType'], string> = {
  joint: '联名券包',
  single_work: '单作品促销券',
  new_work_first_read: '新作首读券',
}

export default function ProjectList() {
  const {
    projects,
    couponDetails,
    selectedProjectId,
    setSelectedProjectId,
    deleteProject,
    setActiveTab,
    endProject,
    refreshProjectStatuses,
    canGenerateSettlement,
  } = useAppStore()

  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  useEffect(() => {
    refreshProjectStatuses()
  }, [refreshProjectStatuses])

  const handleAdd = () => {
    setEditingProject(null)
    setShowForm(true)
  }

  const handleEdit = (project: Project) => {
    setEditingProject(project)
    setShowForm(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('确定要删除该项目吗？相关券码数据也会被删除。')) {
      deleteProject(id)
    }
  }

  const handleVerify = (project: Project) => {
    setSelectedProjectId(project.id)
    setActiveTab('verification')
  }

  const handleEndProject = (project: Project) => {
    if (
      confirm(
        `确定要提前结束「${project.workName}」吗？结束后项目将进入结算流程，无法再恢复为进行中状态。`
      )
    ) {
      endProject(project.id)
    }
  }

  const handleSettlement = (project: Project) => {
    setSelectedProjectId(project.id)
    setActiveTab('settlement')
  }

  const getProjectStats = (projectId: string) => {
    const details = couponDetails.filter((d) => d.projectId === projectId)
    return {
      total: details.length,
      valid: details.filter(
        (d) => d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'
      ).length,
    }
  }

  return (
    <div className="project-list">
      <div className="page-header">
        <div>
          <h2>合作项目列表</h2>
          <p className="subtitle">管理所有漫画券包合作项目，支持状态流转与结算</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={refreshProjectStatuses}>
            刷新状态
          </button>
          <button className="btn btn-primary" onClick={handleAdd}>
            + 新建项目
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>作品名称</th>
              <th>授权方</th>
              <th>券包类型</th>
              <th>面额</th>
              <th>投放渠道</th>
              <th>活动周期</th>
              <th>单价</th>
              <th>数据概览</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 ? (
              <tr>
                <td colSpan={10} className="empty-row">
                  暂无项目数据，点击上方按钮新建项目
                </td>
              </tr>
            ) : (
              projects.map((project) => {
                const stats = getProjectStats(project.id)
                const settlementCheck = canGenerateSettlement(project.id)
                return (
                  <tr
                    key={project.id}
                    className={selectedProjectId === project.id ? 'selected' : ''}
                    onClick={() => setSelectedProjectId(project.id)}
                  >
                    <td className="work-name">{project.workName}</td>
                    <td>{project.licensor}</td>
                    <td>{couponTypeMap[project.couponType]}</td>
                    <td>¥{project.couponDenomination}</td>
                    <td className="channels">
                      {project.distributionChannels.map((ch, idx) => (
                        <span key={idx} className="channel-tag">
                          {ch}
                        </span>
                      ))}
                    </td>
                    <td className="date-range">
                      {dayjs(project.activityStartDate).format('YYYY/MM/DD')}
                      <br />
                      <span className="date-to">
                        ~ {dayjs(project.activityEndDate).format('YYYY/MM/DD')}
                      </span>
                    </td>
                    <td>¥{project.unitPrice.toFixed(2)}</td>
                    <td className="data-overview">
                      {stats.total > 0 ? (
                        <>
                          <div className="overview-line">
                            <span className="overview-label">导入：</span>
                            <span className="overview-value">{stats.total}</span>
                          </div>
                          <div className="overview-line">
                            <span className="overview-label">有效：</span>
                            <span className="overview-value valid">{stats.valid}</span>
                          </div>
                        </>
                      ) : (
                        <span className="no-data">未导入</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${statusMap[project.status].className}`}>
                        {statusMap[project.status].label}
                      </span>
                    </td>
                    <td className="actions" onClick={(e) => e.stopPropagation()}>
                      <button className="btn-link" onClick={() => handleVerify(project)}>
                        核验
                      </button>
                      {(project.status === 'pending' || project.status === 'ongoing') && (
                        <>
                          <button className="btn-link" onClick={() => handleEdit(project)}>
                            编辑
                          </button>
                          {project.status === 'ongoing' && (
                            <button
                              className="btn-link"
                              onClick={() => handleEndProject(project)}
                            >
                              结束活动
                            </button>
                          )}
                        </>
                      )}
                      {(project.status === 'ended' || project.status === 'settled') && (
                        <button
                          className="btn-link"
                          onClick={() => handleSettlement(project)}
                          disabled={!settlementCheck.can && project.status !== 'settled'}
                          title={settlementCheck.reason}
                        >
                          {project.status === 'settled' ? '查看结算' : '生成结算'}
                        </button>
                      )}
                      {project.status === 'pending' && (
                        <button
                          className="btn-link btn-danger"
                          onClick={() => handleDelete(project.id)}
                        >
                          删除
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="project-legend">
        <div className="legend-title">状态说明：</div>
        <span className="legend-item">
          <span className="status-badge status-pending">待开始</span>
          活动尚未到开始日期
        </span>
        <span className="legend-item">
          <span className="status-badge status-ongoing">进行中</span>
          活动正在进行，可导入数据
        </span>
        <span className="legend-item">
          <span className="status-badge status-ended">已结束</span>
          活动已结束，可生成结算
        </span>
        <span className="legend-item">
          <span className="status-badge status-settled">已结算</span>
          已确认结算完成
        </span>
      </div>

      {showForm && (
        <ProjectForm project={editingProject} onClose={() => setShowForm(false)} />
      )}
    </div>
  )
}
