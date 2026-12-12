import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sparkles,
  FileText,
  ArrowRight,
  Check,
  X,
  Pencil,
  CalendarDays,
  UserRound,
  Info,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkOrbit } from "../../contexts/workorbit";
import { sampleNotes } from "../../data/demo";
import { PageHeading, Badge, EmptyState, dateLabel } from "./shared";
import type { Commitment, Priority } from "../../types/workorbit";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
export function ManagerOnly({ title = "A manager workspace" }: { title?: string }) {
  return (
    <section className="panel">
      <EmptyState
        title={title}
        description="Switch to the Manager demo to review commitments and manage your team."
        action={
          <Link to="/my-tasks" className="button-primary">
            Go to my tasks
            <ArrowRight size={15} />
          </Link>
        }
      />
    </section>
  );
}
export function AssistantWorkspace() {
  const { state, saveTask, extractNotes, updateCommitment } = useWorkOrbit();
  const [notes, setNotes] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [info, setInfo] = useState<{ source: string; warnings: string[] } | null>(null),
    [editing, setEditing] = useState<Commitment | null>(null);
  if (state.role !== "Manager") return <ManagerOnly title="Commitment review is manager-only" />;
  const commitments = state.commitments;
  const pending = commitments.filter((c) => c.review === "Awaiting review").length;
  async function extract() {
    if (!notes.trim()) {
      setError("Paste your meeting notes or use the sample.");
      return;
    }
    setError("");
    setBusy(true);
    const result = await extractNotes(notes);
    setBusy(false);
    setInfo(result);
    if (result) toast.success(`${result.commitments.length} commitments ready to review`);
  }
  async function approve(c: Commitment) {
    const { title, description, assignee, deadline, deadlineTime, priority, status } = c;
    const input = { title, description, assignee, deadline, priority, status };
    await saveTask({ ...input, deadlineTime: deadlineTime || "18:00" }, undefined, c.id);
  }
  async function reject(c: Commitment) {
    if (await updateCommitment(c, true)) toast.success("Commitment rejected. No task was created.");
  }
  return (
    <>
      <PageHeading
        title="From conversation to commitment."
        description="Give meeting outcomes a clear owner, a deadline, and a place to move forward."
      />
      <div className="demo-banner">
        <span className="demo-banner-icon">
          <Info size={17} />
        </span>
        <p>
          <strong>AI Assistant.</strong>{" "}
          {info
            ? `${info.source === "llm" ? "Extracted by AI." : "Demo fallback (not AI)."} ${info.warnings.join(" ")}`
            : "Nothing becomes a task until you approve it."}
        </p>
        <span className="demo-label">REVIEW REQUIRED</span>
      </div>
      <div className="assistant-grid">
        <section className="panel notes-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <FileText size={16} />
                Your meeting notes
              </h2>
              <p>Paste a transcript, email, or team discussion.</p>
            </div>
            <span className="small-label">INPUT</span>
          </div>
          <div className="notes-editor">
            <textarea
              aria-label="Meeting notes"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setError("");
              }}
              maxLength={20000}
              placeholder={
                "What did your team commit to?\n\nPaste your notes here, or use our sample meeting to see the demo in action."
              }
            />
            <div className="notes-meta">
              <span>{notes.length.toLocaleString()} / 20,000 characters</span>
              <button
                onClick={() => {
                  setNotes(sampleNotes);
                  setError("");
                }}
              >
                Use sample notes
              </button>
            </div>
          </div>
          {error && (
            <p className="form-error notes-error" role="alert">
              {error}
            </p>
          )}
          <div className="notes-actions">
            <button className="button-primary" onClick={extract} disabled={busy}>
              <Sparkles size={16} />
              {busy ? "Extracting…" : "Extract Commitments"}
              <ArrowRight size={15} />
            </button>
            <span>You review every result</span>
          </div>
          <div className="extraction-steps">
            <h3>A clearer path to action</h3>
            {[
              {
                n: "1",
                title: "Capture the conversation",
                text: "Start with your meeting notes or discussion.",
              },
              {
                n: "2",
                title: "Review every commitment",
                text: "Confirm ownership, priority, and missing details.",
              },
              {
                n: "3",
                title: "Approve with intention",
                text: "Only approved commitments become tasks.",
              },
            ].map((s) => (
              <div key={s.n}>
                <span>{s.n}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="results-section">
          <div className="results-heading">
            <div>
              <h2>
                Extracted commitments<span className="heading-count">{commitments.length}</span>
              </h2>
              <p>
                {commitments.length
                  ? `${pending} awaiting your review`
                  : "Your reviewed commitments start here."}
              </p>
            </div>
            <ShieldCheck size={19} />
          </div>
          {commitments.length ? (
            commitments.map((c) => (
              <article
                className={`panel commitment-card ${c.review !== "Awaiting review" ? "commitment-reviewed" : ""}`}
                key={c.id}
              >
                <div className="commitment-top">
                  <span className="commitment-number">
                    <CheckCircle2 size={15} />
                    COMMITMENT {c.id}
                  </span>
                  <Badge value={c.review} />
                </div>
                <h3>{c.title}</h3>
                <p>{c.description}</p>
                <div className="commitment-details">
                  <span>
                    <UserRound size={14} />
                    {state.employees.find((e) => e.id === c.assignee)?.name ?? "No assignee"}
                  </span>
                  <span>
                    <CalendarDays size={14} />
                    {dateLabel(c.deadline)} {c.deadline && c.deadlineTime}
                    {c.deadline && c.timeDefaulted && " (default time)"}
                  </span>
                  <Badge value={c.priority || "No priority"} />
                </div>
                {c.missing && (
                  <div className="missing-info">
                    <Info size={13} />
                    {c.missing}
                  </div>
                )}
                {c.review === "Awaiting review" ? (
                  <div className="commitment-actions">
                    <button
                      className="button-secondary"
                      aria-label={`Edit ${c.title}`}
                      onClick={() => setEditing(c)}
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <span />
                    <button
                      className="reject-button"
                      aria-label={`Reject ${c.title}`}
                      onClick={() => reject(c)}
                    >
                      <X size={14} />
                      Reject
                    </button>
                    <button
                      className="approve-button"
                      aria-label={`Approve ${c.title}`}
                      disabled={Boolean(c.missing)}
                      onClick={() => approve(c)}
                    >
                      <Check size={14} />
                      Approve
                    </button>
                  </div>
                ) : (
                  <div className="review-outcome">
                    {c.review === "Approved" ? (
                      <>
                        <Check size={14} />
                        <span>Approved and added to your task workspace</span>
                        <Link to="/tasks">
                          View tasks
                          <ArrowRight size={12} />
                        </Link>
                      </>
                    ) : (
                      <>
                        <X size={14} />
                        <span>Rejected · No task created</span>
                      </>
                    )}
                  </div>
                )}
              </article>
            ))
          ) : (
            <div className="panel result-empty">
              <span className="result-empty-icon">
                <Sparkles size={29} />
              </span>
              <h3>Every conversation has a next step.</h3>
              <p>Use the sample notes and extract commitments to explore the review workflow.</p>
              <span className="safe-note">
                <ShieldCheck size={13} />
                Nothing is created without your approval.
              </span>
            </div>
          )}
        </section>
      </div>
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <CommitmentEditor
            key={editing.id}
            commitment={editing}
            onSave={async (c) => {
              if (!(await updateCommitment(c))) return;
              setEditing(null);
              toast.success("Commitment updated for review");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>
    </>
  );
}
function CommitmentEditor({
  commitment,
  onSave,
  onCancel,
}: {
  commitment: Commitment;
  onSave: (c: Commitment) => void;
  onCancel: () => void;
}) {
  const { state } = useWorkOrbit();
  const [form, setForm] = useState(commitment),
    [error, setError] = useState("");
  return (
    <DialogContent className="task-modal">
      <DialogTitle>Edit commitment</DialogTitle>
      <DialogDescription>
        Confirm the details before you approve and create a task.
      </DialogDescription>
      <form
        className="task-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) {
            setError("Please enter a title.");
            return;
          }
          onSave({ ...form, title: form.title.trim() });
        }}
      >
        <label>
          Commitment title
          <input
            maxLength={160}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>
        <label>
          Description
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>
        <div className="form-grid">
          <label>
            Assigned employee
            <select
              value={form.assignee}
              onChange={(e) => setForm({ ...form, assignee: e.target.value })}
            >
              <option value="">Select employee</option>
              {state.employees
                .filter((e) => e.role === "Employee")
                .map((e) => (
                  <option value={e.id} key={e.id}>
                    {e.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Deadline
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </label>
          <label>
            Time (IST)
            <input
              type="time"
              value={form.deadlineTime ?? "18:00"}
              onChange={(e) => setForm({ ...form, deadlineTime: e.target.value })}
            />
          </label>
          <label>
            Priority
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
            >
              <option value="">Select priority</option>
              {["Low", "Medium", "High", "Urgent"].map((p) => (
                <option key={p}>{p}</option>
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
          <span className="action-spacer" />
          <button type="button" className="button-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="button-primary">
            Save commitment
          </button>
        </div>
      </form>
    </DialogContent>
  );
}
