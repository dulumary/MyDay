import { supabase } from './supabase'

export type TodoListItem = {
  id: string
  title: string
  due_date: string | null
  is_completed: boolean
}

type TodoDetail = TodoListItem & {
  description: string | null
  completed_at: string | null
}

const listColumns = 'id,title,due_date,is_completed'

export function watchTodoReads(load: (signal: AbortSignal) => void) {
  let controller = new AbortController()
  load(controller.signal)

  function refreshOnRestore(event: PageTransitionEvent) {
    if (!event.persisted) return
    controller.abort()
    controller = new AbortController()
    load(controller.signal)
  }

  window.addEventListener('pageshow', refreshOnRestore)
  return () => {
    controller.abort()
    window.removeEventListener('pageshow', refreshOnRestore)
  }
}

export async function fetchTodos(signal: AbortSignal, dates?: { start: string; end: string }) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const todos: TodoListItem[] = []
  const pageSize = 1000
  let total = Infinity
  while (todos.length < total) {
    const query = supabase.from('todos').select(listColumns, { count: todos.length === 0 ? 'exact' : undefined })
    if (dates) query.gte('due_date', dates.start).lte('due_date', dates.end)

    const { data, error, count } = await query
      .order('due_date', { nullsFirst: false }).order('id')
      .range(todos.length, todos.length + pageSize - 1).abortSignal(signal)
      .overrideTypes<TodoListItem[], { merge: false }>()
    if (error) throw error
    if (data.length === 0) break
    todos.push(...data)
    total = count ?? total
  }
  return todos
}

export async function fetchTodo(id: string, signal: AbortSignal) {
  if (!supabase) throw new Error('Supabase configuration is missing')

  const { data, error } = await supabase.from('todos').select(`${listColumns},description,completed_at`)
    .eq('id', id).abortSignal(signal).maybeSingle()
    .overrideTypes<TodoDetail, { merge: false }>()
  if (error) throw error
  return data
}
