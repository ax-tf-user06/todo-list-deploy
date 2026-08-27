import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { createTodo, deleteTodo, fetchTodos, updateTodoDone, updateTodoText } from "./api";
import type { Todo } from "./types";

function todayInSeoul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

function isOverdue(todo: Todo): boolean {
  return !todo.done && todo.dueDate !== null && todo.dueDate < todayInSeoul();
}

function formatDueDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${Number(year)}년 ${Number(month)}월 ${Number(day)}일`;
}

function App() {
  const errorId = useId();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<
    "add" | `toggle-${number}` | `delete-${number}` | `edit-${number}` | null
  >(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [editDueDate, setEditDueDate] = useState("");

  const remainingCount = todos.filter((todo) => !todo.done).length;
  const isAdding = pending === "add";

  async function loadTodos() {
    const list = await fetchTodos();
    setTodos(list);
  }

  useEffect(() => {
    loadTodos()
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "목록을 불러오지 못했습니다.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("할 일을 입력해 주세요.");
      return;
    }

    try {
      setError("");
      setPending("add");
      await createTodo(trimmed, dueDate || null);
      setText("");
      setDueDate("");
      await loadTodos();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "추가에 실패했습니다.");
    } finally {
      setPending(null);
    }
  }

  async function handleToggle(todo: Todo) {
    try {
      setError("");
      setPending(`toggle-${todo.id}`);
      await updateTodoDone(todo.id, !todo.done);
      await loadTodos();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "완료 변경에 실패했습니다.");
    } finally {
      setPending(null);
    }
  }

  async function handleDelete(id: number) {
    try {
      setError("");
      setPending(`delete-${id}`);
      await deleteTodo(id);
      await loadTodos();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "삭제에 실패했습니다.");
    } finally {
      setPending(null);
    }
  }

  function startEdit(todo: Todo) {
    setError("");
    setEditingId(todo.id);
    setEditText(todo.text);
    setEditDueDate(todo.dueDate ?? "");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText("");
    setEditDueDate("");
    setError("");
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId === null) {
      return;
    }

    const trimmed = editText.trim();
    if (!trimmed) {
      setError("할 일을 입력해 주세요.");
      return;
    }

    try {
      setError("");
      setPending(`edit-${editingId}`);
      await updateTodoText(editingId, trimmed, editDueDate || null);
      setEditingId(null);
      setEditText("");
      setEditDueDate("");
      await loadTodos();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "수정에 실패했습니다.");
    } finally {
      setPending(null);
    }
  }

  function handleEditKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  }

  return (
    <>
      <a className="skip-link" href="#todo-heading">
        본문 바로가기
      </a>

      <div className="site">
        <header className="site-header">
          <p className="eyebrow">CI 소개</p>
          <h1 id="todo-heading">할 일 목록</h1>
          <p className="lede">
            할 일을 추가하고, 고치고, 끝나면 표시하고, 필요 없으면 삭제합니다. 마감일은 넣지 않아도
            됩니다. 목록은 이 화면이 아니라 서버가 기억합니다.
          </p>
        </header>

        <main className="panel" aria-busy={loading || pending !== null}>
          <form className="add-form" onSubmit={handleAdd} noValidate>
            <label className="visually-hidden" htmlFor="todo-input">
              할 일을 입력하세요
            </label>
            <input
              id="todo-input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="할 일을 입력하세요"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              disabled={isAdding}
              autoComplete="off"
              maxLength={200}
            />
            <label className="visually-hidden" htmlFor="todo-due-date">
              마감일 (선택)
            </label>
            <input
              id="todo-due-date"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              disabled={isAdding}
            />
            <button className="button button--primary" type="submit" disabled={isAdding}>
              {isAdding ? "추가 중" : "추가"}
            </button>
          </form>

          <p
            id={errorId}
            className={error ? "form-status form-status--error" : "form-status"}
            role={error ? "alert" : undefined}
          >
            {error}
          </p>

          <div className="list-meta">
            <p aria-live="polite">남은 할 일 {remainingCount}개</p>
            {loading ? <p className="form-status--loading">불러오는 중</p> : null}
          </div>

          {loading ? (
            <p className="empty-state">목록을 불러오는 중입니다.</p>
          ) : todos.length === 0 ? (
            <p className="empty-state">할 일이 없습니다.</p>
          ) : (
            <ul className="todo-list">
              {todos.map((todo) => {
                const toggling = pending === `toggle-${todo.id}`;
                const deleting = pending === `delete-${todo.id}`;
                const saving = pending === `edit-${todo.id}`;
                const isEditing = editingId === todo.id;
                const busy = toggling || deleting || saving;
                const overdue = isOverdue(todo);

                if (isEditing) {
                  return (
                    <li key={todo.id} className="todo-item todo-item--editing">
                      <form className="edit-form" onSubmit={handleSaveEdit} noValidate>
                        <label className="visually-hidden" htmlFor={`edit-todo-${todo.id}`}>
                          {todo.text} 수정
                        </label>
                        <input
                          id={`edit-todo-${todo.id}`}
                          value={editText}
                          onChange={(event) => setEditText(event.target.value)}
                          onKeyDown={handleEditKeyDown}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? errorId : undefined}
                          disabled={saving}
                          autoComplete="off"
                          maxLength={200}
                          autoFocus
                        />
                        <label className="visually-hidden" htmlFor={`edit-due-${todo.id}`}>
                          {todo.text} 마감일
                        </label>
                        <input
                          id={`edit-due-${todo.id}`}
                          type="date"
                          value={editDueDate}
                          onChange={(event) => setEditDueDate(event.target.value)}
                          disabled={saving}
                        />
                        <div className="todo-actions">
                          <button className="button button--primary" type="submit" disabled={saving}>
                            {saving ? "저장 중" : "저장"}
                          </button>
                          <button
                            className="button button--ghost"
                            type="button"
                            onClick={cancelEdit}
                            disabled={saving}
                          >
                            취소
                          </button>
                        </div>
                      </form>
                    </li>
                  );
                }

                return (
                  <li key={todo.id} className={overdue ? "todo-item todo-item--overdue" : "todo-item"}>
                    <label>
                      <input
                        type="checkbox"
                        checked={todo.done}
                        onChange={() => handleToggle(todo)}
                        disabled={busy || editingId !== null}
                        aria-label={`${todo.text} 완료`}
                      />
                      <span className="todo-copy">
                        <span className={todo.done ? "todo-text is-done" : "todo-text"}>
                          {todo.text}
                        </span>
                        {todo.dueDate ? (
                          <span className={overdue ? "todo-due is-overdue" : "todo-due"}>
                            {overdue
                              ? `마감 ${formatDueDate(todo.dueDate)} · 지남`
                              : `마감 ${formatDueDate(todo.dueDate)}`}
                          </span>
                        ) : null}
                      </span>
                    </label>
                    <div className="todo-actions">
                      <button
                        className="button button--ghost"
                        type="button"
                        onClick={() => startEdit(todo)}
                        disabled={busy || editingId !== null}
                        aria-label={`${todo.text} 수정`}
                      >
                        수정
                      </button>
                      <button
                        className="button button--ghost"
                        type="button"
                        onClick={() => handleDelete(todo.id)}
                        disabled={busy || editingId !== null}
                        aria-label={`${todo.text} 삭제`}
                      >
                        {deleting ? "삭제 중" : "삭제"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>
    </>
  );
}

export default App;
