import { useEffect, useState } from 'react'
import { useAppStore } from './store/useAppStore'
import ProjectList from './components/ProjectList/ProjectList'
import VerificationWindow from './components/VerificationWindow/VerificationWindow'
import SettlementSummary from './components/SettlementSummary/SettlementSummary'
import './styles/global.css'

function App() {
  const { activeTab, setActiveTab, projects, loadMockData } = useAppStore()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    if (projects.length === 0) {
      loadMockData()
    }
  }, [])

  const menuItems = [
    { key: 'projects', label: '合作项目列表', icon: '📋' },
    { key: 'verification', label: '券包核验窗口', icon: '🔍' },
    { key: 'settlement', label: '结算摘要', icon: '💰' },
  ] as const

  return (
    <div className="app-container">
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">📊</span>
            {!sidebarCollapsed && <span className="logo-text">券包对账工具</span>}
          </div>
          <button
            className="collapse-btn"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? '展开' : '收起'}
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.key}
              className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
              onClick={() => setActiveTab(item.key as any)}
              title={item.label}
            >
              <span className="nav-icon">{item.icon}</span>
              {!sidebarCollapsed && <span className="nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          {!sidebarCollapsed && (
            <div className="version-info">
              <span>v1.0.0</span>
            </div>
          )}
        </div>
      </aside>

      <main className="main-content">
        {activeTab === 'projects' && <ProjectList />}
        {activeTab === 'verification' && <VerificationWindow />}
        {activeTab === 'settlement' && <SettlementSummary />}
      </main>
    </div>
  )
}

export default App
