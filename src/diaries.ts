import type { weatherTypes } from './weather'

export const diaryMoods = [
  { emoji: '😄', label: '매우 좋음' },
  { emoji: '🙂', label: '좋음' },
  { emoji: '😐', label: '보통' },
  { emoji: '😞', label: '나쁨' },
  { emoji: '😢', label: '매우 나쁨' },
]

export type Diary = {
  id: string
  date: string
  title: string
  content: string
  place?: string
  weather?: { icon: (typeof weatherTypes)[number]['icon']; label: string }
  mood?: { emoji: string; label: string }
}

export const diaryDateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' })
