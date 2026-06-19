import type { Project, CouponDetail } from '../types'

export function generateMockData(): { projects: Project[]; couponDetails: CouponDetail[] } {
  const projects: Project[] = [
    {
      id: 'proj-001',
      workName: '星海长歌',
      licensor: '星辰动漫工作室',
      couponDenomination: 50,
      couponType: 'joint',
      distributionChannels: ['APP首页', '微信公众号', '微博'],
      activityStartDate: '2026-03-01',
      activityEndDate: '2026-03-31',
      unitPrice: 2.5,
      status: 'ended',
      createdAt: '2026-02-15T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
    },
    {
      id: 'proj-002',
      workName: '都市修真录',
      licensor: '玄光文化',
      couponDenomination: 30,
      couponType: 'single_work',
      distributionChannels: ['APP首页', '抖音'],
      activityStartDate: '2026-04-01',
      activityEndDate: '2026-04-30',
      unitPrice: 1.8,
      status: 'ended',
      createdAt: '2026-03-20T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    },
    {
      id: 'proj-003',
      workName: '剑破苍穹',
      licensor: '剑影漫画社',
      couponDenomination: 20,
      couponType: 'new_work_first_read',
      distributionChannels: ['新作品推荐', 'APP首页'],
      activityStartDate: '2026-05-01',
      activityEndDate: '2026-05-15',
      unitPrice: 3.0,
      status: 'ongoing',
      createdAt: '2026-04-25T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    },
    {
      id: 'proj-004',
      workName: '山海奇谈',
      licensor: '山海文化传播',
      couponDenomination: 100,
      couponType: 'joint',
      distributionChannels: ['APP首页', 'B站', '微信公众号'],
      activityStartDate: '2026-06-01',
      activityEndDate: '2026-06-30',
      unitPrice: 4.0,
      status: 'pending',
      createdAt: '2026-05-20T00:00:00.000Z',
      updatedAt: '2026-05-20T00:00:00.000Z',
    },
  ]

  const couponDetails: CouponDetail[] = []

  const generateDetails = (
    projectId: string,
    workName: string,
    chapters: string[],
    channels: string[],
    count: number,
    duplicateRate: number = 0.03,
    abnormalRate: number = 0.02
  ) => {
    const details: CouponDetail[] = []
    for (let i = 0; i < count; i++) {
      const isDuplicate = Math.random() < duplicateRate
      const isAbnormal = !isDuplicate && Math.random() < abnormalRate
      const hasRead = Math.random() > 0.15
      const chapter = chapters[Math.floor(Math.random() * chapters.length)]
      const channel = channels[Math.floor(Math.random() * channels.length)]

      const claimDate = new Date(2026, 2, 1 + Math.floor(Math.random() * 30))
      const readDate = hasRead
        ? new Date(claimDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000)
        : null

      details.push({
        id: `detail-${projectId}-${i}`,
        projectId,
        couponCode: `CPN${projectId.toUpperCase().slice(-3)}${String(i + 1).padStart(6, '0')}`,
        workName,
        chapter,
        channel,
        claimedAt: claimDate.toISOString(),
        readAt: readDate ? readDate.toISOString() : null,
        userId: `user_${Math.floor(Math.random() * 100000)}`,
        isDuplicate,
        isAbnormal,
        abnormalReason: isAbnormal
          ? Math.random() > 0.5
            ? '设备异常'
            : 'IP地址异常'
          : undefined,
      })
    }
    return details
  }

  couponDetails.push(
    ...generateDetails(
      'proj-001',
      '星海长歌',
      ['第01话', '第02话', '第03话', '第04话', '第05话'],
      ['APP首页', '微信公众号', '微博'],
      1250
    )
  )

  couponDetails.push(
    ...generateDetails(
      'proj-002',
      '都市修真录',
      ['第01话', '第02话', '第03话'],
      ['APP首页', '抖音'],
      890
    )
  )

  couponDetails.push(
    ...generateDetails(
      'proj-003',
      '剑破苍穹',
      ['第01话', '第02话'],
      ['新作品推荐', 'APP首页'],
      560
    )
  )

  return { projects, couponDetails }
}
