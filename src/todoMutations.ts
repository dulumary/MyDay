import { supabase } from './supabase'

export async function updateTodo(id: string, fields: { title: string; due_date: string | null; description: string | null }) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { error } = await supabase.from('todos').update(fields).eq('id', id).select('id').single()
  if (error) throw error
}

export async function setTodoCompleted(id: string, completed: boolean) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { data, error } = await supabase.from('todos')
    .update({ is_completed: completed, completed_at: completed ? new Date().toISOString() : null })
    .eq('id', id).select('is_completed,completed_at').single()
    .overrideTypes<{ is_completed: boolean; completed_at: string | null }, { merge: false }>()
  if (error) throw error
  return data
}

export async function deleteTodo(id: string) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { error } = await supabase.from('todos').delete().eq('id', id).select('id').single()
  if (error) throw error
}
