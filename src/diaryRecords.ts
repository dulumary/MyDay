import { diaryMoods, type Diary } from './diaries'
import type { DiaryPlaceReference } from './kakaoMaps'
import { supabase } from './supabase'
import { weatherTypes } from './weather'

type DiaryFields = Pick<Diary, 'title' | 'date' | 'content'> & {
  place: string | null
  placeReference: DiaryPlaceReference | null
  weather: NonNullable<Diary['weather']> | null
  mood: NonNullable<Diary['mood']> | null
}

type DiaryRow = Pick<Diary, 'title' | 'date' | 'content'> & {
  id: string
  location: string | null
  weather: string | null
  mood: string | null
}

type DiaryPlaceRow = {
  place_id: string | null
  place_url: string | null
  place_keyword: string | null
}

export async function fetchDiaryPlace(userId: string, id: string, signal: AbortSignal) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { data, error } = await supabase.from('diaries')
    .select('place_id,place_url,place_keyword')
    .eq('user_id', userId).eq('id', id)
    .abortSignal(signal).maybeSingle()
    .overrideTypes<DiaryPlaceRow, { merge: false }>()
  if (error) throw error
  return data
}

export async function fetchDiaries(userId: string, signal: AbortSignal, start?: string, end?: string, limit?: number) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const diaries: Diary[] = []
  while (limit === undefined || diaries.length < limit) {
    const pageSize = limit === undefined ? 1000 : Math.min(1000, limit - diaries.length)
    const query = supabase.from('diaries').select('id,date,title,content,location,weather,mood').eq('user_id', userId)
    if (start) query.gte('date', start)
    if (end) query.lte('date', end)
    const { data, error } = await query
      .order('date', { ascending: false }).order('id')
      .range(diaries.length, diaries.length + pageSize - 1).abortSignal(signal)
      .overrideTypes<DiaryRow[], { merge: false }>()
    if (error) throw error
    if (data.length === 0) break
    for (const { location, weather, mood, ...fields } of data) {
      diaries.push({
        ...fields,
        place: location ?? undefined,
        weather: weather ? weatherTypes.find(({ label }) => label === weather) ?? { label: weather, icon: 'cloud' } : undefined,
        mood: mood ? diaryMoods.find(({ label }) => label === mood) ?? { label: mood, emoji: '' } : undefined,
      })
    }
  }
  return diaries
}

export async function saveDiary(userId: string, id: string | undefined, { place, placeReference, weather, mood, ...fields }: DiaryFields) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const values = { ...fields, location: place, weather: weather?.label ?? null, mood: mood?.label ?? null }
  const table = supabase.from('diaries')
  const query = id === undefined
    ? table.insert({
        ...values,
        user_id: userId,
        ...(placeReference && {
          place_id: placeReference.id,
          place_url: placeReference.url,
          place_keyword: placeReference.keyword,
        }),
      })
    : table.update(values).eq('user_id', userId).eq('id', id)
  const { data, error } = await query.select('id').single().overrideTypes<{ id: string }, { merge: false }>()
  if (error) throw error
  return String(data.id)
}

export async function deleteDiary(userId: string, id: string) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { error } = await supabase.from('diaries').delete().eq('user_id', userId).eq('id', id).select('id').single()
  if (error) throw error
}
