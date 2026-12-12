import { useState } from "react";
import { Play, Sparkles } from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";

export function AutomationPanel() {
  const { runAutomation, getBriefing } = useWorkOrbit();
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState(""),
    [briefing, setBriefing] = useState("");
  async function run() {
    setBusy(true);
    const r = await runAutomation();
    setResult(
      r
        ? `${r.reminders_sent} reminders, ${r.overdue_notifications} overdue alerts, ${r.escalations_sent} escalations${r.errors.length ? `, ${r.errors.length} errors` : ""}.`
        : "",
    );
    setBusy(false);
  }
  async function brief() {
    setBusy(true);
    const r = await getBriefing();
    setBriefing(r ? `${r.source === "llm" ? "AI" : "Demo fallback (not AI)"}: ${r.briefing}` : "");
    setBusy(false);
  }
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Automation and daily briefing</h2>
          <p role="status">{result || "Send due reminders and escalations now."}</p>
        </div>
        <div className="heading-actions">
          <button className="button-secondary" disabled={busy} onClick={brief}>
            <Sparkles size={15} />
            Daily briefing
          </button>
          <button className="button-primary" disabled={busy} onClick={run}>
            <Play size={15} />
            Run Automation Now
          </button>
        </div>
      </div>
      {briefing && <p className="settings-body">{briefing}</p>}
    </section>
  );
}
