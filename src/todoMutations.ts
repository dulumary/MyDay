import { supabase } from './supabase'

export async function updateTodo(userId: string, id: string, fields: { title: string; due_date: string | null; description: string | null }) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { error } = await supabase.from('todos').update(fields).eq('user_id', userId).eq('id', id).select('id').single()
  if (error) throw error
}

export async function setTodoCompleted(userId: string, id: string, completed: boolean) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { data, error } = await supabase.from('todos')
    .update({ is_completed: completed, completed_at: completed ? new Date().toISOString() : null })
    .eq('user_id', userId).eq('id', id).select('is_completed,completed_at').single()
    .overrideTypes<{ is_completed: boolean; completed_at: string | null }, { merge: false }>()
  if (error) throw error
  return data
}

export async function deleteTodo(userId: string, id: string) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { error } = await supabase.from('todos').delete().eq('user_id', userId).eq('id', id).select('id').single()
  if (error) throw error
}
