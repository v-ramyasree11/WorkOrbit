import { useState } from "react";
import { Trash2, CalendarDays, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "../ui/alert-dialog";
import { useWorkOrbit } from "../../contexts/workorbit";
import type { Task, TaskInput, TaskStatus, Priority } from "../../types/workorbit";
import { TODAY } from "../../services/live";
import { validateTask } from "../../services/demo-engine";
export function TaskDialog() {
  const { editor, setEditor } = useWorkOrbit();
  return (
    <Dialog open={editor !== null} onOpenChange={(open) => !open && setEditor(null)}>
      {editor && <TaskForm key={typeof editor === "string" ? editor : editor.id} task={editor} />}
    </Dialog>
  );
}
function TaskForm({ task }: { task: Task | "new" }) {
  const { state, saveTask, setEditor, deleteTask } = useWorkOrbit();
  const existing = task !== "new";
  const manager = state.role === "Manager";
  const [form, setForm] = useState<TaskInput>(
    existing
      ? {
          title: task.title,
          description: task.description,
          assignee: task.assignee,
          deadline: task.deadline,
          deadlineTime: task.deadlineTime ?? "18:00",
          priority: task.priority,
          status: task.status,
        }
      : {
          title: "",
          description: "",
          assignee: "",
          deadline: TODAY,
          deadlineTime: "18:00",
          priority: "Medium",
          status: "Pending",
        },
  );
  const [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false);
  function update<K extends keyof TaskInput>(key: K, value: TaskInput[K]) {
    setForm((p) => ({ ...p, [key]: value }));
    setError("");
  }
  return (
    <DialogContent className="task-modal">
      <DialogTitle>
        {existing ? (manager ? "Task details" : "Your task details") : "Create a new task"}
      </DialogTitle>
      <DialogDescription>
        {existing
          ? `${task.id} · Created ${task.createdAt}`
          : "Turn a commitment into a clear, accountable next step."}
      </DialogDescription>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const msg = validateTask(form);
          if (msg) {
            setError(msg);
            return;
          }
          if (await saveTask(form, existing ? task.id : undefined)) setEditor(null);
        }}
        className="task-form"
      >
        <label>
          Task title
          <input
            autoFocus
            maxLength={160}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            disabled={!manager}
            placeholder="What needs to be done?"
          />
        </label>
        <label>
          Description
          <textarea
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            disabled={!manager}
            rows={3}
            placeholder="Add context, requirements, or a definition of done…"
          />
        </label>
        <div className="form-grid">
          <label>
            <span>
              <UserRound size={14} />
              Assigned employee
            </span>
            <select
              value={form.assignee}
              onChange={(e) => update("assignee", e.target.value)}
              disabled={!manager}
            >
              <option value="">Select employee</option>
              {state.employees
                .filter((e) => e.role === "Employee")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            <span>
              <CalendarDays size={14} />
              Deadline
            </span>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => update("deadline", e.target.value)}
              disabled={!manager}
            />
          </label>
          <label>
            Time (IST)
            <input
              type="time"
              required
              value={form.deadlineTime}
              onChange={(e) => update("deadlineTime", e.target.value)}
              disabled={!manager}
            />
          </label>
          <label>
            Priority
            <select
              value={form.priority}
              onChange={(e) => update("priority", e.target.value as Priority)}
              disabled={!manager}
            >
              {["Low", "Medium", "High", "Urgent"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={form.status}
              onChange={(e) => update("status", e.target.value as TaskStatus)}
            >
              {["Pending", "In Progress", "Completed"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          {existing && manager && (
            <button type="button" className="button-danger-subtle" onClick={() => setConfirm(true)}>
              <Trash2 size={15} />
              Delete task
            </button>
          )}
          <div className="action-spacer" />
          <button type="button" className="button-secondary" onClick={() => setEditor(null)}>
            Cancel
          </button>
          <button className="button-primary" type="submit">
            {existing ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this task?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the task from the demo workspace. Its activity history will remain. This
            cannot be undone.
          </AlertDialogDescription>
          <div className="modal-actions">
            <AlertDialogCancel>Keep task</AlertDialogCancel>
            <AlertDialogAction
              className="button-danger"
              onClick={() => {
                if (existing) deleteTask(task.id);
                setEditor(null);
              }}
            >
              Delete permanently
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </DialogContent>
  );
}
