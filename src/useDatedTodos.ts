import { useEffect, useState } from 'react'
import { fetchTodos, watchTodoReads, type TodoListItem } from './todoQueries'

export function useDatedTodos(start: string, end: string) {
  const [result, setResult] = useState<{
    start: string
    end: string
    todos: TodoListItem[] | 'error'
  }>()

  useEffect(() => watchTodoReads((signal) => {
    fetchTodos(signal, { start, end }).then(
      (todos) => { if (!signal.aborted) setResult({ start, end, todos }) },
      () => { if (!signal.aborted) setResult({ start, end, todos: 'error' }) },
    )
  }), [start, end])

  return result?.start === start && result.end === end ? result.todos : null
}
