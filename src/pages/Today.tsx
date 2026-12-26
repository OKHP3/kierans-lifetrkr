import { useState, useMemo, useEffect, useCallback } from 'react'
import { useApp, genId } from '../context/AppContext'
import CheckCircle from '../components/CheckCircle'
import EveningWrapUp from '../components/EveningWrapUp'
import { getTaskDueDate, getTodayISO } from '../lib/date'
import { buildEveningWrapUpSummary, isEveningWrapUpAvailable } from '../lib/eveningWrapUp'
import { useGoogleTasks } from '../hooks/useGoogleTasks'
import type { TaskPriority } from '../types'
import { sortTasksByOrder } from '../lib/taskOrdering'

const PRIORITY_ORDER: Record<TaskPriority, number> = { high: 0, normal: 1, low: 2 }
const PRIORITY_COLORS: Record<TaskPriority, string> = {
  high: '#e07070',
  normal: 'var(--text-ghost)',
  low: 'var(--text-ghost)',
}

export default function Today() {
  const { state, dispatch } = useApp()
  const { loading: googleLoading, error: googleError, retry: retryGoogleTasks } = useGoogleTasks()
  const [showAdd, setShowAdd] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newNotes, setNewNotes] = useState('')
  const [newPriority, setNewPriority] = useState<TaskPriority>('normal')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [showEveningWrapUp, setShowEveningWrapUp] = useState(false)
  const [clockTick, setClockTick] = useState(() => Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => setClockTick(Date.now()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    setShowEveningWrapUp(false)
  }, [state.profile?.sub])

  const now = new Date(clockTick)
  const today = getTodayISO(state.settings.timezone, now)
  const eveningWrapUpAvailable = isEveningWrapUpAvailable(state.settings.timezone, now)
  const eveningSummary = useMemo(() => buildEveningWrapUpSummary(state, today), [
    state,
    today,
  ])
  const closeEveningWrapUp = useCallback(() => setShowEveningWrapUp(false), [])

  const activeTasks = useMemo(() =>
    sortTasksByOrder(state.tasks.filter(t => t.status === 'today')),
    [state.tasks]
  )

  const doneTasks = useMemo(() =>
    state.tasks.filter(t => t.status === 'done' && t.completedAt === today),
    [state.tasks, today]
  )

  function addTask() {
    if (!newTitle.trim()) return
    dispatch({
      type: 'ADD_TASK',
      payload: {
        id: genId(),
        title: newTitle.trim(),
        notes: newNotes.trim() || undefined,
        status: 'today',
        priority: newPriority,
        createdAt: today,
        source: 'manual',
      },
    })
    setNewTitle('')
    setNewNotes('')
    setNewPriority('normal')
    setShowAdd(false)
  }

  function reorderTask(taskId: string, direction: -1 | 1) {
    const index = activeTasks.findIndex(task => task.id === taskId)
    const targetIndex = index + direction
    if (index < 0 || targetIndex < 0 || targetIndex >= activeTasks.length) return
    const orderedIds = activeTasks.map(task => task.id)
    ;[orderedIds[index], orderedIds[targetIndex]] = [orderedIds[targetIndex], orderedIds[index]]
    dispatch({ type: 'REORDER_TASKS', payload: { status: 'today', orderedIds } })
  }

  function dropTask(taskId: string, targetId: string) {
    if (taskId === targetId) return
    const orderedIds = activeTasks.map(task => task.id).filter(id => id !== taskId)
    const targetIndex = orderedIds.indexOf(targetId)
    orderedIds.splice(targetIndex, 0, taskId)
    dispatch({ type: 'REORDER_TASKS', payload: { status: 'today', orderedIds } })
  }

  return (
    <div className="page-content">
      <div style={{ marginBottom: 6 }}>
        <h1 className="page-title">Today</h1>
      </div>

      {/* My Tasks */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <p className="section-label" style={{ margin: 0 }}>MY TASKS</p>
        <span style={{ fontSize: 11, color: 'var(--text-ghost)', fontFamily: 'Space Mono, monospace' }}>
          {doneTasks.length}/{activeTasks.length + doneTasks.length} done
        </span>
      </div>
      {activeTasks.length === 0 && !showAdd ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <p style={{ fontSize: 13, color: 'var(--text-ghost)', margin: '0 0 12px' }}>Nothing on the list. Add something.</p>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>Add task</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeTasks.map((task, index) => (
            <div
              key={task.id}
              className="card"
              draggable
              onDragStart={event => event.dataTransfer.setData('text/plain', task.id)}
              onDragOver={event => event.preventDefault()}
              onDrop={event => { event.preventDefault(); const draggedId = event.dataTransfer.getData('text/plain'); if (draggedId) dropTask(draggedId, task.id) }}
              style={{ padding: '10px 14px' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircle
                  done={false}
                  onToggle={() => dispatch({ type: 'SET_TASK_STATUS', payload: { taskId: task.id, status: 'done' } })}
                />
                <div style={{ flex: 1, minWidth: 0 }} onClick={() => setExpandedId(expandedId === task.id ? null : task.id)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.3 }}>{task.title}</span>
                    {task.priority !== 'normal' && (
                      <span style={{ fontSize: 10, color: PRIORITY_COLORS[task.priority], border: `0.5px solid ${PRIORITY_COLORS[task.priority]}`, borderRadius: 4, padding: '1px 5px', flexShrink: 0, fontFamily: 'Space Mono, monospace', textTransform: 'uppercase' }}>
                        {task.priority}
                      </span>
                    )}
                  </div>
                  {task.notes && <p style={{ fontSize: 12, color: 'var(--text-ghost)', margin: '4px 0 0' }}>{task.notes}</p>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4, marginTop: 8, paddingLeft: 34 }}>
                <button className="btn-ghost" aria-label={`Move ${task.title} up`} disabled={index === 0} onClick={() => reorderTask(task.id, -1)}>↑</button>
                <button className="btn-ghost" aria-label={`Move ${task.title} down`} disabled={index === activeTasks.length - 1} onClick={() => reorderTask(task.id, 1)}>↓</button>
                <span style={{ fontSize: 10, color: 'var(--text-ghost)', alignSelf: 'center', marginLeft: 4 }}>Drag or use arrows to reorder</span>
              </div>
              {expandedId === task.id && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10, paddingLeft: 34 }}>
                  <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => { dispatch({ type: 'SET_TASK_STATUS', payload: { taskId: task.id, status: 'backlog' } }); setExpandedId(null) }}>→ Someday</button>
                  <button className="btn-ghost" style={{ fontSize: 12, color: '#e07070' }} onClick={() => { dispatch({ type: 'DELETE_TASK', payload: task.id }); setExpandedId(null) }}>Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Google Tasks placeholder */}
      {state.isGoogleConnected && state.settings.showGoogleTasks && state.settings.showTasksDueToday && (
        <div style={{ marginTop: 20 }}>
          <p className="section-label">FROM GOOGLE TASKS</p>
          <div className="card">
            {googleLoading ? (
              <p role="status" aria-live="polite" style={{ fontSize: 13, color: 'var(--text-ghost)', margin: 0 }}>Loading Google Tasks…</p>
            ) : googleError ? (
              <div>
                <p role="alert" style={{ fontSize: 12, color: '#e07070', margin: '0 0 8px' }}>{googleError}</p>
                <button className="btn-ghost" style={{ fontSize: 12 }} onClick={retryGoogleTasks}>Retry</button>
              </div>
            ) : state.googleTasks.filter(t => t.due && getTaskDueDate(t.due) <= today && t.status === 'needsAction').length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-ghost)', margin: 0 }}>No Google Tasks due today or overdue.</p>
            ) : (
              state.googleTasks
                .filter(t => t.due && getTaskDueDate(t.due) <= today && t.status === 'needsAction')
                .map(gt => (
                  <div key={gt.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '0.5px solid var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-ghost)', fontSize: 14 }}>○</span>
                    <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>{gt.title}</span>
                    {gt.due && getTaskDueDate(gt.due) < today && (
                      <span style={{ fontSize: 11, color: '#e07070' }}>overdue</span>
                    )}
                    <button
                      className="btn-ghost"
                      style={{ fontSize: 11, padding: '2px 8px' }}
                      onClick={() => dispatch({
                        type: 'ADD_TASK',
                          payload: { id: genId(), title: gt.title, notes: gt.notes || undefined, status: 'today', priority: 'normal', createdAt: getTodayISO(state.settings.timezone), source: 'manual', googleTaskId: gt.id },
                      })}
                    >
                      + Add to My List
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Done section */}
      {doneTasks.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <button
            onClick={() => setShowDone(s => !s)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-ghost)', fontSize: 12, padding: '0 0 8px', fontFamily: 'Space Mono, monospace' }}
          >
            Done ({doneTasks.length}) {showDone ? '▴' : '▾'}
          </button>
          {showDone && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {doneTasks.map(task => (
                <div key={task.id} className="card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle done={true} onToggle={() => dispatch({ type: 'SET_TASK_STATUS', payload: { taskId: task.id, status: 'today' } })} />
                  <span style={{ fontSize: 13, color: 'var(--text-ghost)', textDecoration: 'line-through' }}>{task.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {eveningWrapUpAvailable && (
        <section className="evening-wrap-up-entry" aria-labelledby="evening-wrap-up-entry-title">
          <div>
            <p className="section-label" style={{ marginTop: 0 }}>EVENING WRAP-UP</p>
            <h2 id="evening-wrap-up-entry-title">Ready to set today down?</h2>
            <p>See what was completed and what can wait. Nothing gets changed.</p>
          </div>
          <button
            className="btn-ghost"
            aria-haspopup="dialog"
            onClick={() => setShowEveningWrapUp(true)}
          >
            Open review
          </button>
        </section>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="card" style={{ marginTop: 12 }}>
          <input className="input-field" aria-label="Task title" placeholder="What needs doing?" value={newTitle} onChange={e => setNewTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTask()} autoFocus />
          <input className="input-field" aria-label="Task notes" style={{ marginTop: 8 }} placeholder="Notes (optional)" value={newNotes} onChange={e => setNewNotes(e.target.value)} />
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {(['high', 'normal', 'low'] as TaskPriority[]).map(p => (
              <button key={p} onClick={() => setNewPriority(p)} style={{ flex: 1, padding: '4px 0', borderRadius: 8, border: newPriority === p ? 'none' : '0.5px solid var(--border)', background: newPriority === p ? 'var(--surface-raised)' : 'transparent', color: newPriority === p ? 'var(--text-primary)' : 'var(--text-ghost)', fontSize: 12, cursor: 'pointer', textTransform: 'capitalize' }}>{p}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="btn-primary" style={{ flex: 1 }} onClick={addTask}>Add</button>
            <button className="btn-ghost" onClick={() => { setShowAdd(false); setNewTitle('') }}>Cancel</button>
          </div>
        </div>
      )}

      {!showAdd && (
        <button className="fab" onClick={() => setShowAdd(true)}>+</button>
      )}

      {showEveningWrapUp && eveningWrapUpAvailable && (
        <EveningWrapUp summary={eveningSummary} onClose={closeEveningWrapUp} />
      )}
    </div>
  )
}
