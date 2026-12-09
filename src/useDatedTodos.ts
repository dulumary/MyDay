import { watchRecordReads } from './watchRecordReads'
import { useEffect, useState } from 'react'
import { fetchTodos, type TodoListItem } from './todoQueries'
import { useAuthUserId } from './authSession'

export function useDatedTodos(start: string, end: string) {
  const userId = useAuthUserId()
  const [result, setResult] = useState<{
    start: string
    end: string
    todos: TodoListItem[] | 'error'
  }>()

  useEffect(() => watchRecordReads((signal) => {
    fetchTodos(userId, signal, { start, end }).then(
      (todos) => { if (!signal.aborted) setResult({ start, end, todos }) },
      () => { if (!signal.aborted) setResult({ start, end, todos: 'error' }) },
    )
  }), [userId, start, end])

  return result?.start === start && result.end === end ? result.todos : null
}
