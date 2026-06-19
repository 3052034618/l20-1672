import { useState } from 'react'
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
  const { projects, selectedProjectId, setSelectedProjectId, deleteProject, setActiveTab } =
    useAppStore()
  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)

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

  return (
    <div className="project-list">
      <div className="page-header">
        <div>
          <h2>合作项目列表</h2>
          <p className="subtitle">管理所有漫画券包合作项目</p>
        </div>
        <button className="btn btn-primary" onClick={handleAdd}>
          + 新建项目
        </button>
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
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 ? (
              <tr>
                <td colSpan={9} className="empty-row">
                  暂无项目数据，点击上方按钮新建项目
                </td>
              </tr>
            ) : (
              projects.map((project) => (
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
                  <td>
                    <span className={`status-badge ${statusMap[project.status].className}`}>
                      {statusMap[project.status].label}
                    </span>
                  </td>
                  <td className="actions" onClick={(e) => e.stopPropagation()}>
                    <button className="btn-link" onClick={() => handleVerify(project)}>
                      核验
                    </button>
                    <button className="btn-link" onClick={() => handleEdit(project)}>
                      编辑
                    </button>
                    <button className="btn-link btn-danger" onClick={() => handleDelete(project.id)}>
                      删除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <ProjectForm
          project={editingProject}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}
