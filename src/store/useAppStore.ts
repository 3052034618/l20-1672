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
  SettlementConfirmStatus,
  SettlementConfirmation,
  SettlementTimelineEvent,
  SkippedRow,
  FieldMappingPreset,
  BatchCompareResult,
} from '../types'
import { generateMockData } from '../data/mockData'
import dayjs from 'dayjs'

interface AppState {
  projects: Project[]
  couponDetails: CouponDetail[]
  importBatches: ImportBatch[]
  fieldMappingPresets: FieldMappingPreset[]
  selectedProjectId: string | null
  activeTab: 'projects' | 'verification' | 'settlement'

  setActiveTab: (tab: 'projects' | 'verification' | 'settlement') => void
  setSelectedProjectId: (id: string | null) => void

  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'settlement'>) => void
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
    existingCouponCodes: string[],
    customMapping?: Record<string, string>
  ) => ImportPreviewResult
  confirmImport: (preview: ImportPreviewResult, projectId: string) => ImportBatch
  getImportBatches: (projectId: string) => ImportBatch[]
  revokeImportBatch: (batchId: string, note?: string) => void
  getBatchDetails: (batchId: string) => {
    batch: ImportBatch
    details: CouponDetail[]
    duplicateRows: CouponDetail[]
    missingFieldRows: CouponDetail[]
    normalRows: CouponDetail[]
    skippedRows: SkippedRow[]
  } | null
  compareBatches: (batchIdA: string, batchIdB: string) => BatchCompareResult | null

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

  updateSettlementConfirmation: (
    projectId: string,
    updates: Partial<SettlementConfirmation> & {
      action?: 'platform_confirm' | 'licensor_confirm' | 'invoice' | 'pay' | 'unconfirm'
      note?: string
      by?: string
    }
  ) => void
  computeCurrentSettlementStatus: (s?: SettlementConfirmation) => SettlementConfirmStatus

  saveFieldMappingPreset: (preset: Omit<FieldMappingPreset, 'id' | 'createdAt'>) => FieldMappingPreset
  getFieldMappingPresets: () => FieldMappingPreset[]
  deleteFieldMappingPreset: (presetId: string) => void
  autoMatchPreset: (detectedFields: string[]) => FieldMappingPreset | null

  loadMockData: () => void
}

const generateId = () => Math.random().toString(36).substring(2, 11)

const fieldAliases: Record<string, string> = {
  券码: 'couponCode',
  '券 码': 'couponCode',
  券号: 'couponCode',
  优惠码: 'couponCode',
  couponCode: 'couponCode',
  coupon_code: 'couponCode',
  CouponCode: 'couponCode',
  COUPON_CODE: 'couponCode',
  coupon: 'couponCode',
  code: 'couponCode',
  CODE: 'couponCode',

  作品: 'workName',
  作品名称: 'workName',
  作品名: 'workName',
  漫画: 'workName',
  漫画名称: 'workName',
  workName: 'workName',
  work_name: 'workName',
  WorkName: 'workName',
  WORK_NAME: 'workName',
  work: 'workName',
  title: 'workName',

  章节: 'chapter',
  章节名称: 'chapter',
  章节号: 'chapter',
  话: 'chapter',
  chapter: 'chapter',
  Chapter: 'chapter',
  CHAPTER: 'chapter',
  chapterName: 'chapter',
  chapter_name: 'chapter',
  section: 'chapter',
  episode: 'chapter',

  渠道: 'channel',
  投放渠道: 'channel',
  分发渠道: 'channel',
  来源: 'channel',
  来源渠道: 'channel',
  channel: 'channel',
  Channel: 'channel',
  CHANNEL: 'channel',
  source: 'channel',
  Source: 'channel',
  SOURCE: 'channel',

  领取时间: 'claimedAt',
  领取日期: 'claimedAt',
  发放时间: 'claimedAt',
  发券时间: 'claimedAt',
  claimedAt: 'claimedAt',
  ClaimedAt: 'claimedAt',
  CLAIMED_AT: 'claimedAt',
  claim_time: 'claimedAt',
  claimTime: 'claimedAt',
  claimed_at: 'claimedAt',
  claimAt: 'claimedAt',
  distributeTime: 'claimedAt',
  distribute_time: 'claimedAt',
  核销时间: 'claimedAt',

  阅读时间: 'readAt',
  阅读日期: 'readAt',
  首次阅读: 'readAt',
  实际阅读: 'readAt',
  readAt: 'readAt',
  ReadAt: 'readAt',
  READ_AT: 'readAt',
  read_time: 'readAt',
  readTime: 'readAt',
  read_at: 'readAt',
  readingTime: 'readAt',
  reading_time: 'readAt',

  用户ID: 'userId',
  '用户 ID': 'userId',
  用户id: 'userId',
  用户编号: 'userId',
  账号: 'userId',
  账号ID: 'userId',
  userId: 'userId',
  UserId: 'userId',
  USER_ID: 'userId',
  user_id: 'userId',
  user: 'userId',
  UID: 'userId',
  uid: 'userId',
  account: 'userId',
  accountId: 'userId',
  account_id: 'userId',
}

const requiredMappedFields = ['couponCode', 'chapter', 'channel', 'claimedAt', 'userId']
const requiredFieldDisplayNames: Record<string, string[]> = {
  couponCode: ['券码', 'couponCode', 'coupon_code'],
  chapter: ['章节', 'chapter'],
  channel: ['渠道', 'channel', 'source'],
  claimedAt: ['领取时间', 'claimedAt', 'claim_time'],
  userId: ['用户ID', 'userId', 'user_id'],
}

const defaultReviewCriteria = [
  '仅统计复核状态为"通过"且产生实际阅读行为的券码',
  '重复领取和异常领取的券码，需人工复核通过后方可计入结算',
  '复核状态为"待复核"的异常/重复记录，暂不计入有效券数（按剔除处理）',
  '复核状态为"剔除"的记录，一律排除在结算范围外',
  '无实际阅读记录的券码不计入有效使用',
]

const resolveRowValue = (row: any, mappedKey: string, fieldMapping: Record<string, string>): any => {
  for (const originalCol of Object.keys(fieldMapping)) {
    if (fieldMapping[originalCol] === mappedKey) {
      return row[originalCol]
    }
  }
  return undefined
}

const buildFieldMapping = (detectedFields: string[]): Record<string, string> => {
  const mapping: Record<string, string> = {}
  detectedFields.forEach((f) => {
    const key = String(f).trim()
    if (fieldAliases[key]) {
      mapping[f] = fieldAliases[key]
    } else {
      const normalized = key.replace(/[\s\-]/g, '')
      for (const alias of Object.keys(fieldAliases)) {
        if (alias.replace(/[\s\-]/g, '') === normalized) {
          mapping[f] = fieldAliases[alias]
          break
        }
      }
    }
  })
  return mapping
}

const calculateSettlementStatus = (s?: SettlementConfirmation): SettlementConfirmStatus => {
  if (!s) return 'unconfirmed'
  if (s.paid) return 'paid'
  if (s.invoiced) return 'invoiced'
  if (s.licensorConfirmed) return 'licensor_confirmed'
  if (s.platformConfirmed) return 'platform_confirmed'
  return 'unconfirmed'
}

const createEmptySettlement = (): SettlementConfirmation => ({
  platformConfirmed: false,
  licensorConfirmed: false,
  invoiced: false,
  paid: false,
  currentStatus: 'unconfirmed',
})

const isCouponValidForSettlement = (d: CouponDetail): boolean => {
  if (!d.readAt) return false
  if (d.reviewStatus === 'rejected') return false
  if (d.reviewStatus === 'approved') return true
  if (d.reviewStatus === 'pending') {
    return !d.isDuplicate && !d.isAbnormal
  }
  return false
}

export const useAppStore = create<AppState>((set, get) => ({
  projects: [],
  couponDetails: [],
  importBatches: [],
  fieldMappingPresets: [],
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
      settlement: createEmptySettlement(),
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
        p.id === id
          ? {
              ...p,
              ...updates,
              updatedAt: now,
              settlement: p.settlement || createEmptySettlement(),
            }
          : p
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
        p.id === id
          ? {
              ...p,
              status: 'ended' as ProjectStatus,
              endedAt: now,
              updatedAt: now,
              settlement: p.settlement || createEmptySettlement(),
            }
          : p
      ),
    }))
  },

  markProjectSettled: (id) => {
    const now = new Date().toISOString()
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id
          ? {
              ...p,
              status: 'settled' as ProjectStatus,
              settledAt: now,
              updatedAt: now,
              settlement: p.settlement || createEmptySettlement(),
            }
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
    const activeBatches = get().importBatches.filter(
      (b) => b.projectId === projectId && !b.revoked
    )
    const activeBatchIds = new Set(activeBatches.map((b) => b.id))
    const details = get().couponDetails.filter(
      (d) => d.projectId === projectId && activeBatchIds.has(d.importBatchId)
    )
    const validRead = details.filter(isCouponValidForSettlement)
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

  previewImport: (fileData, fileName, projectId, existingCouponCodes, customMapping) => {
    const project = get().projects.find((p) => p.id === projectId)

    const sampleData = fileData.slice(0, 5)
    const totalRows = fileData.length

    const detectedFields = Object.keys(fileData[0] || {})
    const fieldMapping = customMapping || buildFieldMapping(detectedFields)
    const mappedKeys = new Set(Object.values(fieldMapping))

    const missingFields: string[] = []
    requiredMappedFields.forEach((mappedKey) => {
      if (!mappedKeys.has(mappedKey)) {
        const displayNames = requiredFieldDisplayNames[mappedKey] || [mappedKey]
        missingFields.push(displayNames.join('/'))
      }
    })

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
    const skippedRows: SkippedRow[] = []

    const existingCodeSet = new Set(existingCouponCodes)

    fileData.forEach((row, idx) => {
      const code = String(
        resolveRowValue(row, 'couponCode', fieldMapping) || ''
      ).trim()

      const identifiedFields: Record<string, string> = {}
      const missingFields: string[] = []
      requiredMappedFields.forEach((mappedKey) => {
        const val = resolveRowValue(row, mappedKey, fieldMapping)
        if (val && String(val).trim()) {
          identifiedFields[mappedKey] = String(val).trim()
        } else {
          missingFields.push(requiredFieldDisplayNames[mappedKey]?.join('/') || mappedKey)
        }
      })

      const hasMissing = missingFields.length > 0

      if (!code) {
        skippedRows.push({
          rowIndex: idx,
          rawRow: row,
          identifiedFields,
          missingFields,
          skipReason: '缺少券码字段或券码为空',
        })
        return
      }

      if (hasMissing) {
        skippedRows.push({
          rowIndex: idx,
          rawRow: row,
          couponCode: code,
          identifiedFields,
          missingFields,
          skipReason: `缺少必填字段：${missingFields.join('、')}`,
        })
        return
      }

      if (seenCodesInFile.has(code)) {
        if (!duplicateInFile.includes(code)) duplicateInFile.push(code)
      }
      seenCodesInFile.add(code)

      if (existingCodeSet.has(code)) {
        if (!duplicateInSystem.includes(code)) duplicateInSystem.push(code)
      }

      const readAtRaw = resolveRowValue(row, 'readAt', fieldMapping) || null
      const userId = identifiedFields['userId'] || ''
      const chapter = identifiedFields['chapter'] || ''
      const channel = identifiedFields['channel'] || ''
      const claimedAt = identifiedFields['claimedAt'] || new Date().toISOString()
      const workName = String(
        resolveRowValue(row, 'workName', fieldMapping) || project?.workName || ''
      ).trim()

      parsedData.push({
        projectId,
        couponCode: code,
        workName,
        chapter,
        channel,
        claimedAt,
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
      skippedRows,
    }
  },

  confirmImport: (preview, projectId) => {
    const batchId = generateId()
    const now = new Date().toISOString()

    const validData = preview.parsedData.filter(
      (d) => d.couponCode && d.chapter && d.channel && d.claimedAt && d.userId
    )

    const existingCodes = new Set(
      get()
        .couponDetails.filter((d) => d.projectId === projectId)
        .map((d) => d.couponCode)
    )

    let dupCount = 0
    let missingFieldCount = 0
    let pendingCount = 0

    const finalDetails: CouponDetail[] = validData.map((d) => {
      const isDup = d.isDuplicate || existingCodes.has(d.couponCode)
      const isAbnormal = false
      const hasMissingField = !d.chapter || !d.channel || !d.userId
      if (isDup) dupCount++
      if (hasMissingField) missingFieldCount++
      if (isDup || isAbnormal) pendingCount++
      return {
        ...d,
        id: generateId(),
        importBatchId: batchId,
        isDuplicate: isDup,
        isAbnormal,
        reviewStatus: isDup || isAbnormal ? 'pending' : 'approved',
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
      emptyFields: preview.emptyFields,
      fieldMapping: preview.fieldMapping,
      confirmed: true,
      revoked: false,
      detailStats: {
        totalImported: finalDetails.length,
        duplicates: dupCount,
        missingFieldRows: missingFieldCount,
        normalRows: finalDetails.length - dupCount - missingFieldCount,
        pendingReview: pendingCount,
      },
      skippedRows: preview.skippedRows,
    }

    set((state) => ({
      couponDetails: [...state.couponDetails, ...finalDetails],
      importBatches: [...state.importBatches, batch],
    }))

    return batch
  },

  getImportBatches: (projectId) => {
    return get()
      .importBatches.filter((b) => b.projectId === projectId)
      .sort((a, b) => new Date(b.importedAt).getTime() - new Date(a.importedAt).getTime())
  },

  revokeImportBatch: (batchId, note) => {
    const now = new Date().toISOString()
    set((state) => ({
      importBatches: state.importBatches.map((b) =>
        b.id === batchId
          ? {
              ...b,
              revoked: true,
              revokedAt: now,
              revokedBy: 'current_user',
              revokeNote: note || b.revokeNote,
            }
          : b
      ),
    }))
  },

  getBatchDetails: (batchId) => {
    const batch = get().importBatches.find((b) => b.id === batchId)
    if (!batch) return null
    const details = get().couponDetails.filter((d) => d.importBatchId === batchId)
    return {
      batch,
      details,
      duplicateRows: details.filter((d) => d.isDuplicate),
      missingFieldRows: details.filter((d) => !d.chapter || !d.channel || !d.userId),
      normalRows: details.filter((d) => !d.isDuplicate && !d.isAbnormal && d.chapter && d.channel),
      skippedRows: batch.skippedRows || [],
    }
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
    const activeBatches = get().importBatches.filter(
      (b) => b.projectId === projectId && !b.revoked
    )
    const activeBatchIds = new Set(activeBatches.map((b) => b.id))
    const details = get().couponDetails.filter(
      (d) => d.projectId === projectId && activeBatchIds.has(d.importBatchId)
    )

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

    details.forEach((d) => {
      if (!stats.byWork[d.workName]) {
        stats.byWork[d.workName] = { claimed: 0, read: 0, valid: 0 }
      }
      stats.byWork[d.workName].claimed++
      if (d.readAt) stats.byWork[d.workName].read++
      if (isCouponValidForSettlement(d)) stats.byWork[d.workName].valid++

      if (!stats.byChapter[d.chapter]) {
        stats.byChapter[d.chapter] = { claimed: 0, read: 0, valid: 0 }
      }
      stats.byChapter[d.chapter].claimed++
      if (d.readAt) stats.byChapter[d.chapter].read++
      if (isCouponValidForSettlement(d)) stats.byChapter[d.chapter].valid++

      if (!stats.byChannel[d.channel]) {
        stats.byChannel[d.channel] = { claimed: 0, read: 0, valid: 0 }
      }
      stats.byChannel[d.channel].claimed++
      if (d.readAt) stats.byChannel[d.channel].read++
      if (isCouponValidForSettlement(d)) stats.byChannel[d.channel].valid++
    })

    return stats
  },

  generateSettlement: () => {
    const { projects, couponDetails, importBatches } = get()
    const items = projects
      .filter((p) => p.status === 'ended' || p.status === 'settled')
      .map((p) => {
        const activeBatchIds = new Set(
          importBatches.filter((b) => b.projectId === p.id && !b.revoked).map((b) => b.id)
        )
        const projectDetails = couponDetails.filter(
          (d) => d.projectId === p.id && activeBatchIds.has(d.importBatchId)
        )

        const duplicateExcluded = projectDetails.filter(
          (d) => d.isDuplicate && d.reviewStatus !== 'approved'
        ).length
        const abnormalExcluded = projectDetails.filter(
          (d) => d.isAbnormal && !d.isDuplicate && d.reviewStatus !== 'approved'
        ).length
        const reviewPending = projectDetails.filter(
          (d) => d.reviewStatus === 'pending' && (d.isDuplicate || d.isAbnormal)
        ).length
        const reviewRejected = projectDetails.filter(
          (d) => d.reviewStatus === 'rejected'
        ).length
        const reviewApproved = projectDetails.filter(
          (d) => d.reviewStatus === 'approved'
        ).length
        const noReadExcluded = projectDetails.filter(
          (d) => !d.readAt && d.reviewStatus !== 'rejected' && !(d.isDuplicate && d.reviewStatus === 'approved')
        ).length

        const validCount = projectDetails.filter(isCouponValidForSettlement).length
        const settlement = p.settlement || createEmptySettlement()
        const confirmStatus = calculateSettlementStatus(settlement)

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
          reviewPending,
          duplicateExcluded,
          abnormalExcluded,
          noReadExcluded,
          confirmStatus,
          platformConfirmed: settlement.platformConfirmed,
          licensorConfirmed: settlement.licensorConfirmed,
          invoiced: settlement.invoiced,
          paid: settlement.paid,
          settlement,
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
    const { projects, couponDetails, importBatches } = get()
    const project = projects.find((p) => p.id === projectId)
    if (!project) return null

    const check = get().canGenerateSettlement(projectId)
    if (!check.can) return null

    const activeBatchIds = new Set(
      importBatches.filter((b) => b.projectId === projectId && !b.revoked).map((b) => b.id)
    )
    const projectDetails = couponDetails.filter(
      (d) => d.projectId === projectId && activeBatchIds.has(d.importBatchId)
    )

    const duplicateExcluded = projectDetails.filter(
      (d) => d.isDuplicate && d.reviewStatus !== 'approved'
    ).length
    const abnormalExcluded = projectDetails.filter(
      (d) => d.isAbnormal && !d.isDuplicate && d.reviewStatus !== 'approved'
    ).length
    const reviewPending = projectDetails.filter((d) => d.reviewStatus === 'pending').length
    const reviewApproved = projectDetails.filter((d) => d.reviewStatus === 'approved').length
    const reviewRejected = projectDetails.filter((d) => d.reviewStatus === 'rejected').length
    const noReadExcluded = projectDetails.filter(
      (d) => !d.readAt && d.reviewStatus !== 'rejected' && !(d.isDuplicate && d.reviewStatus === 'approved')
    ).length

    const validCount = projectDetails.filter(isCouponValidForSettlement).length

    const channelMap = new Map<string, { claimed: number; valid: number }>()
    const chapterMap = new Map<string, { claimed: number; valid: number }>()

    projectDetails.forEach((d) => {
      const isValid = isCouponValidForSettlement(d)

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

  updateSettlementConfirmation: (projectId, updates) => {
    const now = new Date().toISOString()
    const by = updates.by || 'current_user'
    set((state) => ({
      projects: state.projects.map((p) => {
        if (p.id !== projectId) return p
        const existing = p.settlement || createEmptySettlement()
        let next: SettlementConfirmation = { ...existing }
        const timelineEvent: SettlementTimelineEvent = {
          time: now,
          action: '',
          operator: by,
          note: updates.note,
        }

        const projectDetails = state.couponDetails.filter(
          (d) => d.projectId === projectId
        )
        const activeBatchIds = new Set(
          state.importBatches.filter((b) => b.projectId === projectId && !b.revoked).map((b) => b.id)
        )
        const activeDetails = projectDetails.filter((d) => activeBatchIds.has(d.importBatchId))
        const validCount = activeDetails.filter(isCouponValidForSettlement).length
        const currentAmount = validCount * (p.unitPrice || 0)
        timelineEvent.amount = currentAmount

        switch (updates.action) {
          case 'platform_confirm':
            next.platformConfirmed = true
            next.platformConfirmedAt = now
            next.platformConfirmedBy = by
            if (updates.note) next.platformNote = updates.note
            timelineEvent.action = '平台商务确认'
            break
          case 'licensor_confirm':
            next.licensorConfirmed = true
            next.licensorConfirmedAt = now
            next.licensorConfirmedBy = by
            if (updates.note) next.licensorNote = updates.note
            timelineEvent.action = '版权方确认'
            break
          case 'invoice':
            next.invoiced = true
            next.invoicedAt = now
            if (updates.invoiceNo) next.invoiceNo = updates.invoiceNo
            timelineEvent.action = '登记开票'
            timelineEvent.note = updates.invoiceNo
            break
          case 'pay':
            next.paid = true
            next.paidAt = now
            timelineEvent.action = '标记已付款'
            break
          case 'unconfirm':
            next = createEmptySettlement()
            timelineEvent.action = '撤销确认'
            break
        }

        if (updates.platformNote !== undefined) next.platformNote = updates.platformNote
        if (updates.licensorNote !== undefined) next.licensorNote = updates.licensorNote
        if (updates.invoiceNo !== undefined) next.invoiceNo = updates.invoiceNo

        next.currentStatus = calculateSettlementStatus(next)
        if (timelineEvent.action) {
          next.timeline = [...(next.timeline || []), timelineEvent]
        }

        return {
          ...p,
          settlement: next,
          updatedAt: now,
        }
      }),
    }))
  },

  computeCurrentSettlementStatus: (s) => calculateSettlementStatus(s),

  compareBatches: (batchIdA, batchIdB) => {
    const batchA = get().importBatches.find((b) => b.id === batchIdA)
    const batchB = get().importBatches.find((b) => b.id === batchIdB)
    if (!batchA || !batchB) return null

    const detailsA = get().couponDetails.filter((d) => d.importBatchId === batchIdA)
    const detailsB = get().couponDetails.filter((d) => d.importBatchId === batchIdB)
    const project = get().projects.find((p) => p.id === batchA.projectId)
    const unitPrice = project?.unitPrice || 0

    const mapA = new Map(detailsA.map((d) => [d.couponCode, d]))
    const mapB = new Map(detailsB.map((d) => [d.couponCode, d]))

    const addedCodes = detailsB.filter((d) => !mapA.has(d.couponCode))
    const removedCodes = detailsA.filter((d) => !mapB.has(d.couponCode))
    const commonCodes: BatchCompareResult['commonCodes'] = []
    detailsA.forEach((dA) => {
      const dB = mapB.get(dA.couponCode)
      if (dB) {
        commonCodes.push({
          code: dA.couponCode,
          detailA: dA,
          detailB: dB,
          statusChanged: dA.reviewStatus !== dB.reviewStatus || dA.isDuplicate !== dB.isDuplicate,
        })
      }
    })

    const allCodes = new Set([...mapA.keys(), ...mapB.keys()])
    const channelMap = new Map<string, { countA: number; countB: number }>()
    const chapterMap = new Map<string, { countA: number; countB: number }>()

    allCodes.forEach((code) => {
      const dA = mapA.get(code)
      const dB = mapB.get(code)
      const chA = dA?.channel || ''
      const chB = dB?.channel || ''
      const cpA = dA?.chapter || ''
      const cpB = dB?.chapter || ''

      if (dA) {
        if (!channelMap.has(chA)) channelMap.set(chA, { countA: 0, countB: 0 })
        channelMap.get(chA)!.countA++
        if (!chapterMap.has(cpA)) chapterMap.set(cpA, { countA: 0, countB: 0 })
        chapterMap.get(cpA)!.countA++
      }
      if (dB) {
        if (!channelMap.has(chB)) channelMap.set(chB, { countA: 0, countB: 0 })
        channelMap.get(chB)!.countB++
        if (!chapterMap.has(cpB)) chapterMap.set(cpB, { countA: 0, countB: 0 })
        chapterMap.get(cpB)!.countB++
      }
    })

    const channelDiff = Array.from(channelMap.entries()).map(([channel, v]) => ({
      channel,
      countA: v.countA,
      countB: v.countB,
      diff: v.countB - v.countA,
      amountDiff: (v.countB - v.countA) * unitPrice,
    }))

    const chapterDiff = Array.from(chapterMap.entries()).map(([chapter, v]) => ({
      chapter,
      countA: v.countA,
      countB: v.countB,
      diff: v.countB - v.countA,
      amountDiff: (v.countB - v.countA) * unitPrice,
    }))

    return { batchA, batchB, addedCodes, removedCodes, commonCodes, channelDiff, chapterDiff }
  },

  saveFieldMappingPreset: (preset) => {
    const newPreset: FieldMappingPreset = {
      ...preset,
      id: generateId(),
      createdAt: new Date().toISOString(),
    }
    set((state) => ({
      fieldMappingPresets: [...state.fieldMappingPresets, newPreset],
    }))
    return newPreset
  },

  getFieldMappingPresets: () => {
    return get().fieldMappingPresets
  },

  deleteFieldMappingPreset: (presetId) => {
    set((state) => ({
      fieldMappingPresets: state.fieldMappingPresets.filter((p) => p.id !== presetId),
    }))
  },

  autoMatchPreset: (detectedFields) => {
    const presets = get().fieldMappingPresets
    if (presets.length === 0) return null
    const detectedSet = new Set(detectedFields.map((f) => String(f).trim()))
    let bestMatch: FieldMappingPreset | null = null
    let bestScore = 0
    for (const preset of presets) {
      const presetKeys = Object.keys(preset.fieldMapping)
      const overlap = presetKeys.filter((k) => detectedSet.has(k)).length
      const score = overlap / Math.max(presetKeys.length, detectedFields.length)
      if (score > bestScore && score >= 0.5) {
        bestScore = score
        bestMatch = preset
      }
    }
    return bestMatch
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
