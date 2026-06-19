import { create } from 'zustand'
import type {
  Project,
  CouponDetail,
  SettlementSummary,
  VerificationStats,
  ImportPreviewResult,
  ImportBatch,
  ReviewStatus,
  ProjectSettlement,
  ProjectStatus,
} from '../types'
import { generateMockData } from '../data/mockData'
import dayjs from 'dayjs'

interface AppState {
  projects: Project[]
  couponDetails: CouponDetail[]
  importBatches: ImportBatch[]
  selectedProjectId: string | null
  activeTab: 'projects' | 'verification' | 'settlement'

  setActiveTab: (tab: 'projects' | 'verification' | 'settlement') => void
  setSelectedProjectId: (id: string | null) => void

  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => void
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  endProject: (id: string) => void
  markProjectSettled: (id: string) => void
  refreshProjectStatuses: () => void
  canGenerateSettlement: (projectId: string) => { can: boolean; reason?: string }

  previewImport: (
    fileData: any[],
    fileName: string,
    projectId: string,
    existingCouponCodes: string[]
  ) => ImportPreviewResult
  confirmImport: (preview: ImportPreviewResult, projectId: string) => ImportBatch
  getImportBatches: (projectId: string) => ImportBatch[]

  reviewCoupon: (
    detailId: string,
    status: ReviewStatus,
    note?: string
  ) => void
  batchReviewCoupons: (
    detailIds: string[],
    status: ReviewStatus,
    note?: string
  ) => void

  getVerificationStats: (projectId: string) => VerificationStats
  generateSettlement: () => SettlementSummary
  generateProjectSettlement: (projectId: string) => ProjectSettlement | null

  loadMockData: () => void
}

const generateId = () => Math.random().toString(36).substring(2, 11)

const fieldAliases: Record<string, string> = {
  券码: 'couponCode',
  couponCode: 'couponCode',
  coupon_code: 'couponCode',
  作品: 'workName',
  作品名称: 'workName',
  workName: 'workName',
  work_name: 'workName',
  章节: 'chapter',
  chapter: 'chapter',
  渠道: 'channel',
  channel: 'channel',
  领取时间: 'claimedAt',
  claimedAt: 'claimedAt',
  claim_time: 'claimedAt',
  阅读时间: 'readAt',
  readAt: 'readAt',
  read_time: 'readAt',
  用户ID: 'userId',
  userId: 'userId',
  user_id: 'userId',
}

const defaultReviewCriteria = [
  '排除重复领取记录（同一用户/设备多次领取同一券码）',
  '排除异常领取记录（设备异常、IP异常等系统判定的风险行为）',
  '仅统计实际产生阅读行为的有效券码',
  '商务复核通过的异常记录可计入结算，剔除的记录排除',
  '复核状态为"待复核"的记录暂不计入，需先完成复核',
]

export const useAppStore = create<AppState>((set, get) => ({
  projects: [],
  couponDetails: [],
  importBatches: [],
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
    get().refreshProjectStatuses()
  },

  updateProject: (id, updates) => {
    const now = new Date().toISOString()
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: now } : p
      ),
    }))
    get().refreshProjectStatuses()
  },

  deleteProject: (id) => {
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      couponDetails: state.couponDetails.filter((d) => d.projectId !== id),
      importBatches: state.importBatches.filter((b) => b.projectId !== id),
      selectedProjectId: state.selectedProjectId === id ? null : state.selectedProjectId,
    }))
  },

  endProject: (id) => {
    const now = new Date().toISOString()
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, status: 'ended' as ProjectStatus, endedAt: now, updatedAt: now } : p
      ),
    }))
  },

  markProjectSettled: (id) => {
    const now = new Date().toISOString()
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id
          ? { ...p, status: 'settled' as ProjectStatus, settledAt: now, updatedAt: now }
          : p
      ),
    }))
  },

  refreshProjectStatuses: () => {
    const now = dayjs()
    set((state) => ({
      projects: state.projects.map((p) => {
        if (p.status === 'settled') return p
        const start = dayjs(p.activityStartDate)
        const end = dayjs(p.activityEndDate)
        let newStatus: ProjectStatus = p.status
        if (now.isBefore(start)) {
          newStatus = 'pending'
        } else if (now.isAfter(end)) {
          if (p.status === 'pending' || p.status === 'ongoing') {
            newStatus = 'ended'
          }
        } else {
          if (p.status === 'pending') {
            newStatus = 'ongoing'
          }
        }
        return { ...p, status: newStatus }
      }),
    }))
  },

  canGenerateSettlement: (projectId) => {
    const project = get().projects.find((p) => p.id === projectId)
    if (!project) return { can: false, reason: '项目不存在' }
    if (project.status !== 'ended' && project.status !== 'settled') {
      return { can: false, reason: '项目尚未结束，无法生成结算' }
    }
    const details = get().couponDetails.filter((d) => d.projectId === projectId)
    const validRead = details.filter(
      (d) => d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'
    )
    if (validRead.length === 0) {
      return { can: false, reason: '暂无有效阅读数据' }
    }
    const pendingReview = details.filter(
      (d) => (d.isDuplicate || d.isAbnormal) && d.reviewStatus === 'pending'
    )
    if (pendingReview.length > 0) {
      return {
        can: true,
        reason: `注意：有 ${pendingReview.length} 条待复核记录，将按默认规则（异常剔除）计算`,
      }
    }
    return { can: true }
  },

  previewImport: (fileData, fileName, projectId, existingCouponCodes) => {
    const project = get().projects.find((p) => p.id === projectId)

    const sampleData = fileData.slice(0, 5)
    const totalRows = fileData.length

    const detectedFields = Object.keys(fileData[0] || {})
    const fieldMapping: Record<string, string> = {}
    detectedFields.forEach((f) => {
      if (fieldAliases[f]) {
        fieldMapping[f] = fieldAliases[f]
      }
    })

    const requiredOriginalFields = ['券码', '章节', '渠道', '领取时间', '用户ID']
    const missingFields = requiredOriginalFields.filter((f) => !detectedFields.includes(f))

    const emptyFields: Record<string, number> = {}
    detectedFields.forEach((f) => {
      const emptyCount = fileData.filter((row) => !row[f] || String(row[f]).trim() === '').length
      if (emptyCount > 0) {
        emptyFields[f] = emptyCount
      }
    })

    const parsedData: Omit<CouponDetail, 'id' | 'importBatchId' | 'reviewStatus'>[] = []
    const seenCodesInFile = new Set<string>()
    const duplicateInFile: string[] = []
    const duplicateInSystem: string[] = []

    fileData.forEach((row) => {
      const code = String(row['券码'] || row['couponCode'] || '').trim()
      if (!code) return

      if (seenCodesInFile.has(code)) {
        if (!duplicateInFile.includes(code)) duplicateInFile.push(code)
      }
      seenCodesInFile.add(code)

      if (existingCouponCodes.includes(code)) {
        if (!duplicateInSystem.includes(code)) duplicateInSystem.push(code)
      }

      const readAtRaw = row['阅读时间'] || row['readAt'] || null
      const userId = String(row['用户ID'] || row['userId'] || '').trim()

      parsedData.push({
        projectId,
        couponCode: code,
        workName: String(row['作品'] || row['workName'] || project?.workName || '').trim(),
        chapter: String(row['章节'] || row['chapter'] || '').trim(),
        channel: String(row['渠道'] || row['channel'] || '').trim(),
        claimedAt: String(row['领取时间'] || row['claimedAt'] || new Date().toISOString()),
        readAt: readAtRaw ? String(readAtRaw) : null,
        userId,
        isDuplicate: duplicateInFile.includes(code) || duplicateInSystem.includes(code),
        isAbnormal: false,
      })
    })

    const validRows = parsedData.filter(
      (d) =>
        d.couponCode &&
        d.chapter &&
        d.channel &&
        d.claimedAt &&
        d.userId &&
        !duplicateInSystem.includes(d.couponCode)
    ).length

    return {
      fileName,
      totalRows,
      validRows,
      missingFields,
      emptyFields,
      duplicateInFile: duplicateInFile.slice(0, 20),
      duplicateInSystem: duplicateInSystem.slice(0, 20),
      fieldMapping,
      sampleData,
      parsedData,
    }
  },

  confirmImport: (preview, projectId) => {
    const batchId = generateId()
    const now = new Date().toISOString()

    const validData = preview.parsedData.filter(
      (d) => d.couponCode && d.chapter && d.channel && d.claimedAt && d.userId
    )

    const existingCodes = new Set(
      get().couponDetails.filter((d) => d.projectId === projectId).map((d) => d.couponCode)
    )

    const finalDetails: CouponDetail[] = validData.map((d) => {
      const isDup =
        d.isDuplicate || existingCodes.has(d.couponCode)
      const isAbnormal = false
      return {
        ...d,
        id: generateId(),
        importBatchId: batchId,
        isDuplicate: isDup,
        isAbnormal,
        reviewStatus: (isDup || isAbnormal) ? 'pending' : 'approved',
      }
    })

    const batch: ImportBatch = {
      id: batchId,
      projectId,
      fileName: preview.fileName,
      importedAt: now,
      totalRows: preview.totalRows,
      validRows: finalDetails.length,
      duplicateInFile: preview.duplicateInFile.length,
      duplicateInSystem: preview.duplicateInSystem.length,
      missingFields: preview.missingFields,
      fieldMapping: preview.fieldMapping,
      confirmed: true,
    }

    set((state) => ({
      couponDetails: [...state.couponDetails, ...finalDetails],
      importBatches: [...state.importBatches, batch],
    }))

    return batch
  },

  getImportBatches: (projectId) => {
    return get().importBatches.filter((b) => b.projectId === projectId)
  },

  reviewCoupon: (detailId, status, note) => {
    const now = new Date().toISOString()
    set((state) => ({
      couponDetails: state.couponDetails.map((d) =>
        d.id === detailId
          ? {
              ...d,
              reviewStatus: status,
              reviewNote: note || d.reviewNote,
              reviewedAt: now,
              reviewedBy: 'current_user',
            }
          : d
      ),
    }))
  },

  batchReviewCoupons: (detailIds, status, note) => {
    const now = new Date().toISOString()
    const idSet = new Set(detailIds)
    set((state) => ({
      couponDetails: state.couponDetails.map((d) =>
        idSet.has(d.id)
          ? {
              ...d,
              reviewStatus: status,
              reviewNote: note || d.reviewNote,
              reviewedAt: now,
              reviewedBy: 'current_user',
            }
          : d
      ),
    }))
  },

  getVerificationStats: (projectId) => {
    const details = get().couponDetails.filter((d) => d.projectId === projectId)

    const stats: VerificationStats = {
      totalClaimed: details.length,
      totalRead: details.filter((d) => d.readAt).length,
      duplicateCount: details.filter((d) => d.isDuplicate).length,
      abnormalCount: details.filter((d) => d.isAbnormal).length,
      pendingReviewCount: details.filter((d) => d.reviewStatus === 'pending').length,
      approvedCount: details.filter((d) => d.reviewStatus === 'approved').length,
      rejectedCount: details.filter((d) => d.reviewStatus === 'rejected').length,
      byWork: {},
      byChapter: {},
      byChannel: {},
    }

    const isValid = (d: CouponDetail) =>
      d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'

    details.forEach((d) => {
      if (!stats.byWork[d.workName]) {
        stats.byWork[d.workName] = { claimed: 0, read: 0, valid: 0 }
      }
      stats.byWork[d.workName].claimed++
      if (d.readAt) stats.byWork[d.workName].read++
      if (isValid(d)) stats.byWork[d.workName].valid++

      if (!stats.byChapter[d.chapter]) {
        stats.byChapter[d.chapter] = { claimed: 0, read: 0, valid: 0 }
      }
      stats.byChapter[d.chapter].claimed++
      if (d.readAt) stats.byChapter[d.chapter].read++
      if (isValid(d)) stats.byChapter[d.chapter].valid++

      if (!stats.byChannel[d.channel]) {
        stats.byChannel[d.channel] = { claimed: 0, read: 0, valid: 0 }
      }
      stats.byChannel[d.channel].claimed++
      if (d.readAt) stats.byChannel[d.channel].read++
      if (isValid(d)) stats.byChannel[d.channel].valid++
    })

    return stats
  },

  generateSettlement: () => {
    const { projects, couponDetails } = get()
    const items = projects
      .filter((p) => p.status === 'ended' || p.status === 'settled')
      .map((p) => {
        const projectDetails = couponDetails.filter((d) => d.projectId === p.id)
        const duplicateExcluded = projectDetails.filter((d) => d.isDuplicate).length
        const abnormalExcluded = projectDetails.filter(
          (d) => d.isAbnormal && !d.isDuplicate
        ).length
        const reviewRejected = projectDetails.filter(
          (d) => d.reviewStatus === 'rejected'
        ).length
        const reviewApproved = projectDetails.filter(
          (d) => d.reviewStatus === 'approved'
        ).length
        const noReadExcluded = projectDetails.filter(
          (d) => !d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'
        ).length

        const validCount = projectDetails.filter(
          (d) =>
            d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'
        ).length

        return {
          id: p.id,
          workName: p.workName,
          licensor: p.licensor,
          validCouponCount: validCount,
          unitPrice: p.unitPrice,
          totalAmount: validCount * p.unitPrice,
          couponType: p.couponType,
          activityPeriod: `${p.activityStartDate} ~ ${p.activityEndDate}`,
          reviewApproved,
          reviewRejected,
          duplicateExcluded,
          abnormalExcluded,
          noReadExcluded,
        }
      })
      .filter((item) => item.validCouponCount > 0)

    return {
      items,
      totalValidCoupons: items.reduce((sum, item) => sum + item.validCouponCount, 0),
      totalAmount: items.reduce((sum, item) => sum + item.totalAmount, 0),
      generatedAt: new Date().toISOString(),
    }
  },

  generateProjectSettlement: (projectId) => {
    const { projects, couponDetails } = get()
    const project = projects.find((p) => p.id === projectId)
    if (!project) return null

    const check = get().canGenerateSettlement(projectId)
    if (!check.can) return null

    const projectDetails = couponDetails.filter((d) => d.projectId === projectId)

    const duplicateExcluded = projectDetails.filter((d) => d.isDuplicate).length
    const abnormalExcluded = projectDetails.filter(
      (d) => d.isAbnormal && !d.isDuplicate
    ).length
    const reviewPending = projectDetails.filter((d) => d.reviewStatus === 'pending').length
    const reviewApproved = projectDetails.filter((d) => d.reviewStatus === 'approved').length
    const reviewRejected = projectDetails.filter((d) => d.reviewStatus === 'rejected').length
    const noReadExcluded = projectDetails.filter(
      (d) => !d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'
    ).length

    const validCount = projectDetails.filter(
      (d) => d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'
    ).length

    const channelMap = new Map<string, { claimed: number; valid: number }>()
    const chapterMap = new Map<string, { claimed: number; valid: number }>()

    projectDetails.forEach((d) => {
      const isValid =
        d.readAt && !d.isDuplicate && !d.isAbnormal && d.reviewStatus !== 'rejected'

      if (!channelMap.has(d.channel)) {
        channelMap.set(d.channel, { claimed: 0, valid: 0 })
      }
      const ch = channelMap.get(d.channel)!
      ch.claimed++
      if (isValid) ch.valid++

      if (!chapterMap.has(d.chapter)) {
        chapterMap.set(d.chapter, { claimed: 0, valid: 0 })
      }
      const cp = chapterMap.get(d.chapter)!
      cp.claimed++
      if (isValid) cp.valid++
    })

    const channelBreakdown = Array.from(channelMap.entries()).map(([channel, v]) => ({
      channel,
      claimed: v.claimed,
      valid: v.valid,
      amount: v.valid * project.unitPrice,
    }))

    const chapterBreakdown = Array.from(chapterMap.entries()).map(([chapter, v]) => ({
      chapter,
      claimed: v.claimed,
      valid: v.valid,
      amount: v.valid * project.unitPrice,
    }))

    return {
      projectId: project.id,
      workName: project.workName,
      licensor: project.licensor,
      couponType: project.couponType,
      activityStartDate: project.activityStartDate,
      activityEndDate: project.activityEndDate,
      activityPeriod: `${project.activityStartDate} ~ ${project.activityEndDate}`,
      unitPrice: project.unitPrice,
      totalImported: projectDetails.length,
      duplicateExcluded,
      abnormalExcluded,
      noReadExcluded,
      reviewPending,
      reviewApproved,
      reviewRejected,
      validCouponCount: validCount,
      totalAmount: validCount * project.unitPrice,
      channelBreakdown,
      chapterBreakdown,
      reviewCriteria: [...defaultReviewCriteria],
      generatedAt: new Date().toISOString(),
      settlementNo: `JS${project.id.toUpperCase().slice(0, 6)}${dayjs().format('YYYYMMDDHHmm')}`,
    }
  },

  loadMockData: () => {
    const mockData = generateMockData()
    set({
      projects: mockData.projects,
      couponDetails: mockData.couponDetails,
      importBatches: mockData.importBatches,
    })
  },
}))
