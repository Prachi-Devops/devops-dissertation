
import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [todos, setTodos] = useState([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadTodos() {
    try {
      const response = await fetch('/api/todos')
      if (!response.ok) throw new Error()
      const data = await response.json()
      setTodos(data)
      setError('')
    } catch {
      setError('Cannot connect to Flask API. Check your backend.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
  async function fetchInitialTodos() {
    await loadTodos()
  }

  fetchInitialTodos()
}, [])

  async function addTodo(e) {
    e.preventDefault()
    if (!title.trim()) return

    try {
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() }),
      })
      if (!response.ok) throw new Error()
      setTitle('')
      await loadTodos()
    } catch {
      setError('Task could not be added.')
    }
  }

  async function updateTodo(todo) {
    try {
      const response = await fetch(`/api/todos/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: todo.title,
          done: !todo.done,
        }),
      })
      if (!response.ok) throw new Error()
      await loadTodos()
    } catch {
      setError('Task could not be updated.')
    }
  }

  async function deleteTodo(id) {
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error()
      await loadTodos()
    } catch {
      setError('Task could not be deleted.')
    }
  }

  const completed = todos.filter(todo => todo.done).length

  return (
    <main className="app">

      <header className="header">
        <div className="logo">✓</div>
        <div className="brand">
          <h1>TO-DO-API</h1>
          <p>Smart Task Management Application</p>
        </div>
      </header>

      <section className="welcome">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h2>Stay focused. Get things done.</h2>
        <p>Organize your tasks and make every day productive.</p>
      </section>

      <section className="stats">
        <div className="stat">
          <span>Total Tasks</span>
          <strong>{todos.length}</strong>
        </div>

        <div className="stat">
          <span>Completed</span>
          <strong>{completed}</strong>
        </div>

        <div className="stat">
          <span>Pending</span>
          <strong>{todos.length - completed}</strong>
        </div>
      </section>

      <section className="task-panel">
        <h2>My Tasks</h2>

        <form onSubmit={addTodo} className="add-form">
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="What do you need to do?"
            maxLength={200}
          />
          <button type="submit">+ Add Task</button>
        </form>

        {error && <p className="error">{error}</p>}

        {loading ? (
          <p>Loading tasks...</p>
        ) : todos.length === 0 ? (
          <p className="empty">No tasks yet. Add your first task!</p>
        ) : (
          todos.map(todo => (
            <div className="task" key={todo.id}>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(todo.done)}
                  onChange={() => updateTodo(todo)}
                />
                <span className={todo.done ? 'done' : ''}>
                  {todo.title}
                </span>
              </label>

              <button
                className="delete"
                onClick={() => deleteTodo(todo.id)}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </section>

      <footer>
        TO-DO-API | Built with React, Flask & PostgreSQL
      </footer>

    </main>
  )
}

export default App
