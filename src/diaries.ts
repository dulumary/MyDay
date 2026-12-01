export const diaryMoods = [
  { emoji: '😄', label: '매우 좋음' },
  { emoji: '🙂', label: '좋음' },
  { emoji: '😐', label: '보통' },
  { emoji: '😞', label: '나쁨' },
  { emoji: '😢', label: '매우 나쁨' },
]

export type Diary = {
  id: number
  date: string
  title: string
  content: string
  place?: string
  createdAt: string
  updatedAt: string
  weather?: { icon: 'sun' | 'cloud'; label: string }
  mood?: { emoji: string; label: string }
}

export const sampleDiaries: readonly Diary[] = [
  {
    id: 1,
    date: '2026-11-29',
    title: '느긋하게 보낸 주말',
    createdAt: '2026-11-29T20:15:00+09:00',
    updatedAt: '2026-11-29T21:10:00+09:00',
    content: '늦게 일어나 창문을 열었다. 하늘은 흐렸지만 빗소리 대신 바람 소리가 들렸다. 점심에는 냉장고에 남은 채소로 수프를 끓이고 어제 읽다 만 책을 펼쳤다.\n\n오후에는 잠깐 집 앞을 걸으며 다음 주에 하고 싶은 일을 생각했다. 저녁에는 내일 입을 옷과 가방을 미리 챙겨 두었다. 할 일을 하나씩 마치고도 시간이 남아서 좋아하는 음악을 들으며 하루를 마무리했다.',
    weather: { icon: 'cloud', label: '흐림' },
    mood: diaryMoods[2],
  },
  {
    id: 2,
    date: '2026-11-30',
    title: '따뜻한 커피로 시작한 월요일',
    place: '동네 커피집',
    createdAt: '2026-11-30T19:30:00+09:00',
    updatedAt: '2026-12-01T08:45:00+09:00',
    content: '출근길에 커피를 사서 햇볕이 드는 길로 돌아갔다. 손이 따뜻해지니 월요일 아침이 한결 가벼웠다.',
    weather: { icon: 'sun', label: '맑음' },
    mood: diaryMoods[1],
  },
  {
    id: 3,
    date: '2026-11-26',
    title: '도서관에 들른 날',
    place: '동네 도서관',
    createdAt: '2026-11-26T20:00:00+09:00',
    updatedAt: '2026-11-26T20:00:00+09:00',
    content: '퇴근길에 도서관에 들러 예약해 둔 책을 빌렸다. 첫 장만 읽으려고 했는데 집에 가기 전에 한 장을 더 읽었다.',
    mood: diaryMoods[0],
  },
  {
    id: 4,
    date: '2026-11-24',
    title: '책상 정리',
    createdAt: '2026-11-24T21:00:00+09:00',
    updatedAt: '2026-11-24T21:00:00+09:00',
    content: '쌓아 둔 종이를 정리하고 오래된 메모를 꺼내 읽었다. 빈자리에 작은 화분을 놓았다.',
  },
]

export const diaryDateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' })

export function sortDiaries(diaries: readonly Diary[]) {
  return [...diaries].sort((first, second) => second.date.localeCompare(first.date))
}
