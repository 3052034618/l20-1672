import { create } from 'zustand'
import type { Project, CouponDetail, SettlementSummary, VerificationStats } from '../types'
import { generateMockData } from '../data/mockData'

interface AppState {
  projects: Project[]
  couponDetails: CouponDetail[]
  selectedProjectId: string | null
  activeTab: 'projects' | 'verification' | 'settlement'

  setActiveTab: (tab: 'projects' | 'verification' | 'settlement') => void
  setSelectedProjectId: (id: string | null) => void

  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => void
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void

  importCouponDetails: (details: Omit<CouponDetail, 'id'>[]) => void
  getVerificationStats: (projectId: string) => VerificationStats
  generateSettlement: () => SettlementSummary

  loadMockData: () => void
}

const generateId = () => Math.random().toString(36).substring(2, 11)

export const useAppStore = create<AppState>((set, get) => ({
  projects: [],
  couponDetails: [],
  selectedProjectId: null,
  activeTab: 'projects',

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedProjectId: (id) => set({ selectedProjectId: id }),

  addProject: (project) => {
    const now = new Date().toISOString()
    const newProject: Project = {
      ...project,
      id: generateId(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    }
    set((state) => ({
      projects: [...state.projects, newProject],
    }))
  },

  updateProject: (id, updates) => {
    const now = new Date().toISOString()
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: now } : p
      ),
    }))
  },

  deleteProject: (id) => {
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      couponDetails: state.couponDetails.filter((d) => d.projectId !== id),
      selectedProjectId: state.selectedProjectId === id ? null : state.selectedProjectId,
    }))
  },

  importCouponDetails: (details) => {
    const newDetails = details.map((d) => ({ ...d, id: generateId() }))
    set((state) => ({
      couponDetails: [...state.couponDetails, ...newDetails],
    }))
  },

  getVerificationStats: (projectId) => {
    const details = get().couponDetails.filter((d) => d.projectId === projectId)

    const stats: VerificationStats = {
      totalClaimed: details.length,
      totalRead: details.filter((d) => d.readAt).length,
      duplicateCount: details.filter((d) => d.isDuplicate).length,
      abnormalCount: details.filter((d) => d.isAbnormal).length,
      byWork: {},
      byChapter: {},
      byChannel: {},
    }

    details.forEach((d) => {
      if (!stats.byWork[d.workName]) {
        stats.byWork[d.workName] = { claimed: 0, read: 0 }
      }
      stats.byWork[d.workName].claimed++
      if (d.readAt) stats.byWork[d.workName].read++

      if (!stats.byChapter[d.chapter]) {
        stats.byChapter[d.chapter] = { claimed: 0, read: 0 }
      }
      stats.byChapter[d.chapter].claimed++
      if (d.readAt) stats.byChapter[d.chapter].read++

      if (!stats.byChannel[d.channel]) {
        stats.byChannel[d.channel] = { claimed: 0, read: 0 }
      }
      stats.byChannel[d.channel].claimed++
      if (d.readAt) stats.byChannel[d.channel].read++
    })

    return stats
  },

  generateSettlement: () => {
    const { projects, couponDetails } = get()
    const items = projects
      .filter((p) => p.status === 'ended' || p.status === 'settled')
      .map((p) => {
        const projectDetails = couponDetails.filter(
          (d) => d.projectId === p.id && !d.isDuplicate && !d.isAbnormal
        )
        const validCount = projectDetails.filter((d) => d.readAt).length
        return {
          id: p.id,
          workName: p.workName,
          licensor: p.licensor,
          validCouponCount: validCount,
          unitPrice: p.unitPrice,
          totalAmount: validCount * p.unitPrice,
          couponType: p.couponType,
          activityPeriod: `${p.activityStartDate} ~ ${p.activityEndDate}`,
        }
      })

    return {
      items,
      totalValidCoupons: items.reduce((sum, item) => sum + item.validCouponCount, 0),
      totalAmount: items.reduce((sum, item) => sum + item.totalAmount, 0),
      generatedAt: new Date().toISOString(),
    }
  },

  loadMockData: () => {
    const mockData = generateMockData()
    set({
      projects: mockData.projects,
      couponDetails: mockData.couponDetails,
    })
  },
}))
