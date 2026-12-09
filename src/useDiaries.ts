import { useEffect, useState } from 'react'
import type { Diary } from './diaries'
import { fetchDiaries } from './diaryRecords'
import { watchRecordReads } from './watchRecordReads'
import { useAuthUserId } from './authSession'

export function useDiaries(start?: string, end?: string, limit?: number) {
  const userId = useAuthUserId()
  const [result, setResult] = useState<{
    start?: string
    end?: string
    limit?: number
    diaries: Diary[] | 'error'
  }>()

  useEffect(() => watchRecordReads((signal) => {
    fetchDiaries(userId, signal, start, end, limit).then(
      (diaries) => { if (!signal.aborted) setResult({ start, end, limit, diaries }) },
      () => { if (!signal.aborted) setResult({ start, end, limit, diaries: 'error' }) },
    )
  }), [userId, start, end, limit])

  return result && result.start === start && result.end === end && result.limit === limit
    ? result.diaries
    : null
}
