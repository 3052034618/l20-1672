export type CouponType = 'joint' | 'single_work' | 'new_work_first_read'

export type ProjectStatus = 'pending' | 'ongoing' | 'ended' | 'settled'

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
}

export interface CouponDetail {
  id: string
  projectId: string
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
}

export interface VerificationStats {
  totalClaimed: number
  totalRead: number
  duplicateCount: number
  abnormalCount: number
  byWork: Record<string, { claimed: number; read: number }>
  byChapter: Record<string, { claimed: number; read: number }>
  byChannel: Record<string, { claimed: number; read: number }>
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
}

export interface SettlementSummary {
  items: SettlementItem[]
  totalValidCoupons: number
  totalAmount: number
  generatedAt: string
}
