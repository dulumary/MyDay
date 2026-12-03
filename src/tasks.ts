export type Task = {
  id: number | string
  title: string
  date?: string
  completedDate?: string
  details?: string
}

export const sampleTasks: Task[] = [
  { id: 1, title: '주간 일정 정리하기', date: '2026-12-01', details: '이번 주 약속 확인하기\n마감 일정을 캘린더에 표시하기' },
  { id: 2, title: '도서관 책 반납하기', date: '2026-12-03' },
  { id: 3, title: '아침 산책하기', date: '2026-12-01', completedDate: '2026-12-01' },
  { id: 4, title: '다음 주 장보기 목록 작성하기', date: '2026-12-05' },
  { id: 5, title: '11월 지출 정리하기', date: '2026-11-30', completedDate: '2026-11-30' },
]

export const taskDateFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

export function todayDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
