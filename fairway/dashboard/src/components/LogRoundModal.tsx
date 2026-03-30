import { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { api } from "../lib/api";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function LogRoundModal({ onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    course_name: "",
    total_score: "",
    played_at: new Date().toISOString().split("T")[0],
    total_putts: "",
    fairways_hit: "",
    fairways_total: "14",
    greens_in_regulation: "",
    course_rating: "",
    slope_rating: "",
    weather_conditions: "",
    notes: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.course_name || !form.total_score) {
      setError("Course name and score are required.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.createRound({
        course_name: form.course_name,
        total_score: parseInt(form.total_score),
        played_at: new Date(form.played_at).toISOString(),
        total_putts: form.total_putts ? parseInt(form.total_putts) : null,
        fairways_hit: form.fairways_hit ? parseInt(form.fairways_hit) : null,
        fairways_total: form.fairways_total ? parseInt(form.fairways_total) : null,
        greens_in_regulation: form.greens_in_regulation ? parseInt(form.greens_in_regulation) : null,
        course_rating: form.course_rating ? parseFloat(form.course_rating) : null,
        slope_rating: form.slope_rating ? parseInt(form.slope_rating) : null,
        weather_conditions: form.weather_conditions || null,
        notes: form.notes || null,
      });
      onSuccess();
    } catch (e: any) {
      setError(e.message ?? "Failed to log round.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .modal-backdrop {
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.7);
          backdrop-filter: blur(4px);
          z-index: 100;
          display: flex; align-items: center; justify-content: center;
        }
        .modal {
          background: #161619;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          padding: 28px;
          width: 100%;
          max-width: 520px;
          max-height: 90vh;
          overflow-y: auto;
          color: #e8e6e0;
          font-family: 'DM Sans', system-ui, sans-serif;
        }
        .modal-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 24px;
        }
        .modal-title { font-size: 18px; font-weight: 600; }
        .modal-close {
          background: none; border: none; color: #6b7280;
          cursor: pointer; padding: 4px;
        }
        .modal-close:hover { color: #e8e6e0; }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .form-group { display: flex; flex-direction: column; gap: 6px; }
        .form-group.full { grid-column: 1 / -1; }
        .form-label { font-size: 12px; font-weight: 500; color: #9ca3af; }
        .form-input {
          background: #0d0d0f;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          padding: 10px 12px;
          color: #e8e6e0;
          font-size: 14px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.15s;
        }
        .form-input:focus { border-color: rgba(74,222,128,0.4); }
        .form-divider {
          grid-column: 1 / -1;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #4b5563;
          padding-top: 8px;
          border-top: 1px solid rgba(255,255,255,0.05);
        }
        .modal-footer {
          display: flex; gap: 12px; justify-content: flex-end;
          margin-top: 24px;
        }
        .error-msg {
          background: rgba(239,68,68,0.1);
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 13px;
          color: #f87171;
          grid-column: 1 / -1;
        }
      `}</style>
      <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal">
          <div className="modal-header">
            <div className="modal-title">Log a round</div>
            <button className="modal-close" onClick={onClose}><X size={18} /></button>
          </div>

          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">Course name *</label>
              <input className="form-input" value={form.course_name} onChange={e => set("course_name", e.target.value)} placeholder="Sun Peaks Golf Resort" />
            </div>

            <div className="form-group">
              <label className="form-label">Total score *</label>
              <input className="form-input" type="number" value={form.total_score} onChange={e => set("total_score", e.target.value)} placeholder="82" />
            </div>

            <div className="form-group">
              <label className="form-label">Date played</label>
              <input className="form-input" type="date" value={form.played_at} onChange={e => set("played_at", e.target.value)} />
            </div>

            <div className="form-divider">Scoring stats</div>

            <div className="form-group">
              <label className="form-label">Total putts</label>
              <input className="form-input" type="number" value={form.total_putts} onChange={e => set("total_putts", e.target.value)} placeholder="34" />
            </div>

            <div className="form-group">
              <label className="form-label">Greens in regulation</label>
              <input className="form-input" type="number" value={form.greens_in_regulation} onChange={e => set("greens_in_regulation", e.target.value)} placeholder="9" />
            </div>

            <div className="form-group">
              <label className="form-label">Fairways hit</label>
              <input className="form-input" type="number" value={form.fairways_hit} onChange={e => set("fairways_hit", e.target.value)} placeholder="8" />
            </div>

            <div className="form-group">
              <label className="form-label">Fairways total</label>
              <input className="form-input" type="number" value={form.fairways_total} onChange={e => set("fairways_total", e.target.value)} placeholder="14" />
            </div>

            <div className="form-divider">Course info (for handicap)</div>

            <div className="form-group">
              <label className="form-label">Course rating</label>
              <input className="form-input" type="number" step="0.1" value={form.course_rating} onChange={e => set("course_rating", e.target.value)} placeholder="71.2" />
            </div>

            <div className="form-group">
              <label className="form-label">Slope rating</label>
              <input className="form-input" type="number" value={form.slope_rating} onChange={e => set("slope_rating", e.target.value)} placeholder="128" />
            </div>

            <div className="form-group full">
              <label className="form-label">Weather conditions</label>
              <input className="form-input" value={form.weather_conditions} onChange={e => set("weather_conditions", e.target.value)} placeholder="Calm, 18°C" />
            </div>

            <div className="form-group full">
              <label className="form-label">Notes</label>
              <input className="form-input" value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Struggled off the tee today…" />
            </div>

            {error && <div className="error-msg">{error}</div>}
          </div>

          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? <><Loader2 size={13} /> Saving…</> : "Save round"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
