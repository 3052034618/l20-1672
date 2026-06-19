export type CouponType = 'joint' | 'single_work' | 'new_work_first_read'

export type ProjectStatus = 'pending' | 'ongoing' | 'ended' | 'settled'

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export type SettlementConfirmStatus =
  | 'unconfirmed'
  | 'platform_confirmed'
  | 'licensor_confirmed'
  | 'invoiced'
  | 'paid'

export interface SettlementTimelineEvent {
  time: string
  action: string
  operator?: string
  note?: string
  amount?: number
}

export interface SettlementConfirmation {
  platformConfirmed: boolean
  platformConfirmedAt?: string
  platformConfirmedBy?: string
  platformNote?: string
  licensorConfirmed: boolean
  licensorConfirmedAt?: string
  licensorConfirmedBy?: string
  licensorNote?: string
  invoiced: boolean
  invoicedAt?: string
  invoiceNo?: string
  paid: boolean
  paidAt?: string
  currentStatus: SettlementConfirmStatus
  timeline?: SettlementTimelineEvent[]
}

export interface Project {
  id: string
  workName: string
  licensor: string
  couponDenomination: number
  couponType: CouponType
  distributionChannels: string[]
  activityStartDate: string
  activityEndDate: string
  unitPrice: number
  status: ProjectStatus
  createdAt: string
  updatedAt: string
  endedAt?: string
  settledAt?: string
  settlement?: SettlementConfirmation
}

export interface CouponDetail {
  id: string
  projectId: string
  importBatchId: string
  couponCode: string
  workName: string
  chapter: string
  channel: string
  claimedAt: string
  readAt: string | null
  userId: string
  isDuplicate: boolean
  isAbnormal: boolean
  abnormalReason?: string
  reviewStatus: ReviewStatus
  reviewNote?: string
  reviewedAt?: string
  reviewedBy?: string
}

export interface SkippedRow {
  rowIndex: number
  rawRow: Record<string, any>
  couponCode?: string
  identifiedFields: Record<string, string>
  missingFields: string[]
  skipReason: string
}

export interface ImportBatch {
  id: string
  projectId: string
  fileName: string
  importedAt: string
  totalRows: number
  validRows: number
  duplicateInFile: number
  duplicateInSystem: number
  missingFields: string[]
  emptyFields: Record<string, number>
  fieldMapping: Record<string, string>
  confirmed: boolean
  revoked: boolean
  revokedAt?: string
  revokedBy?: string
  revokeNote?: string
  detailStats: {
    totalImported: number
    duplicates: number
    missingFieldRows: number
    normalRows: number
    pendingReview: number
  }
  skippedRows?: SkippedRow[]
}

export interface VerificationStats {
  totalClaimed: number
  totalRead: number
  duplicateCount: number
  abnormalCount: number
  pendingReviewCount: number
  approvedCount: number
  rejectedCount: number
  byWork: Record<string, { claimed: number; read: number; valid: number }>
  byChapter: Record<string, { claimed: number; read: number; valid: number }>
  byChannel: Record<string, { claimed: number; read: number; valid: number }>
}

export interface ImportPreviewResult {
  fileName: string
  totalRows: number
  validRows: number
  missingFields: string[]
  emptyFields: Record<string, number>
  duplicateInFile: string[]
  duplicateInSystem: string[]
  fieldMapping: Record<string, string>
  sampleData: any[]
  parsedData: Omit<CouponDetail, 'id' | 'importBatchId' | 'reviewStatus'>[]
  skippedRows: SkippedRow[]
}

export interface SettlementItem {
  id: string
  workName: string
  licensor: string
  validCouponCount: number
  unitPrice: number
  totalAmount: number
  couponType: CouponType
  activityPeriod: string
  reviewApproved: number
  reviewRejected: number
  reviewPending: number
  duplicateExcluded: number
  abnormalExcluded: number
  noReadExcluded: number
  confirmStatus: SettlementConfirmStatus
  platformConfirmed: boolean
  licensorConfirmed: boolean
  invoiced: boolean
  paid: boolean
  settlement?: SettlementConfirmation
}

export interface SettlementSummary {
  items: SettlementItem[]
  totalValidCoupons: number
  totalAmount: number
  generatedAt: string
}

export interface ProjectSettlement {
  projectId: string
  workName: string
  licensor: string
  couponType: CouponType
  activityStartDate: string
  activityEndDate: string
  activityPeriod: string
  unitPrice: number
  totalImported: number
  duplicateExcluded: number
  abnormalExcluded: number
  noReadExcluded: number
  reviewPending: number
  reviewApproved: number
  reviewRejected: number
  validCouponCount: number
  totalAmount: number
  channelBreakdown: Array<{
    channel: string
    claimed: number
    valid: number
    amount: number
  }>
  chapterBreakdown: Array<{
    chapter: string
    claimed: number
    valid: number
    amount: number
  }>
  reviewCriteria: string[]
  generatedAt: string
  settlementNo: string
}

export interface FieldMappingPreset {
  id: string
  name: string
  platformName?: string
  fieldMapping: Record<string, string>
  createdAt: string
}

export interface BatchCompareResult {
  batchA: ImportBatch
  batchB: ImportBatch
  addedCodes: CouponDetail[]
  removedCodes: CouponDetail[]
  commonCodes: Array<{ code: string; detailA: CouponDetail; detailB: CouponDetail; statusChanged: boolean }>
  channelDiff: Array<{ channel: string; countA: number; countB: number; diff: number; amountDiff: number }>
  chapterDiff: Array<{ chapter: string; countA: number; countB: number; diff: number; amountDiff: number }>
}
