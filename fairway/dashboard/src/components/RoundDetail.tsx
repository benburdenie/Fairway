import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { format, parseISO } from "date-fns";
import { ArrowLeft, Brain, Loader2 } from "lucide-react";
import { api } from "../lib/api";
import type { Round, Insight } from "../types";

interface Props {
  roundId: number;
  onBack: () => void;
}

const SCORE_COLOR: Record<string, string> = {
  "Eagle":       "#a855f7",
  "Birdie":      "#4ade80",
  "Par":         "#6b7280",
  "Bogey":       "#facc15",
  "Double Bogey":"#f97316",
};

function getScoreColor(label: string): string {
  if (label.includes("Albatross") || label.includes("Eagle")) return SCORE_COLOR["Eagle"];
  if (label.includes("Birdie")) return SCORE_COLOR["Birdie"];
  if (label.includes("Par")) return SCORE_COLOR["Par"];
  if (label.includes("Double")) return SCORE_COLOR["Double Bogey"];
  if (label.includes("Bogey")) return SCORE_COLOR["Bogey"];
  return "#ef4444";
}

export function RoundDetail({ roundId, onBack }: Props) {
  const [round, setRound] = useState<Round | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [r, history] = await Promise.allSettled([
          api.getRound(roundId),
          api.getInsightHistory(roundId),
        ]);
        if (r.status === "fulfilled") setRound(r.value);
        if (history.status === "fulfilled" && history.value.length > 0) {
          const singleRound = history.value.find(i => i.insight_type === "single_round");
          if (singleRound) setInsight(singleRound);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [roundId]);

  const handleAnalyze = async () => {
    setAiLoading(true);
    try {
      const result = await api.analyzeRound(roundId);
      setInsight(result);
    } catch {
      // silent
    } finally {
      setAiLoading(false);
    }
  };

  if (loading || !round) {
    return (
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", color:"#6b7280", gap:10, fontFamily:"DM Sans, system-ui" }}>
        <Loader2 size={18} /> Loading round…
      </div>
    );
  }

  const chartData = round.holes.map(h => ({
    hole: `H${h.hole_number}`,
    strokes: h.strokes,
    par: h.par,
    diff: h.score_to_par,
    label: h.score_label,
  }));

  return (
    <>
      <style>{`
        .rd { min-height:100vh; background:#0d0d0f; color:#e8e6e0; font-family:'DM Sans',system-ui,sans-serif; }
        .rd-topbar { display:flex; align-items:center; gap:16px; padding:18px 32px; border-bottom:1px solid rgba(255,255,255,0.06); }
        .rd-back { background:none; border:1px solid rgba(255,255,255,0.08); border-radius:8px; color:#9ca3af; cursor:pointer; padding:8px 14px; display:flex; align-items:center; gap:6px; font-size:13px; font-family:inherit; }
        .rd-back:hover { color:#e8e6e0; }
        .rd-course { font-size:20px; font-weight:600; }
        .rd-date { font-size:13px; color:#6b7280; }
        .rd-main { max-width:1100px; margin:0 auto; padding:32px; }
        .rd-meta { display:flex; gap:12px; flex-wrap:wrap; margin-bottom:32px; }
        .rd-chip { background:#161619; border:1px solid rgba(255,255,255,0.06); border-radius:8px; padding:8px 16px; font-size:13px; }
        .rd-chip span { color:#6b7280; margin-right:6px; }
        .rd-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:24px; }
        .rd-card { background:#161619; border:1px solid rgba(255,255,255,0.06); border-radius:12px; padding:24px; }
        .rd-card-title { font-size:14px; font-weight:600; margin-bottom:4px; }
        .rd-card-sub { font-size:12px; color:#6b7280; margin-bottom:20px; }
        .scorecard { width:100%; border-collapse:collapse; font-size:13px; }
        .scorecard th { text-align:center; padding:8px 4px; color:#6b7280; font-weight:500; border-bottom:1px solid rgba(255,255,255,0.06); font-size:11px; }
        .scorecard td { text-align:center; padding:8px 4px; border-bottom:1px solid rgba(255,255,255,0.04); }
        .scorecard tr:last-child td { border-bottom:none; }
        .score-cell { font-weight:600; }
        .gir-dot { width:8px; height:8px; border-radius:50%; display:inline-block; }
        .fwy-dot { width:8px; height:8px; border-radius:50%; display:inline-block; }
        .rd-ai { background:#161619; border:1px solid rgba(99,102,241,0.25); border-radius:12px; padding:24px; margin-bottom:24px; }
        .rd-ai-header { display:flex; align-items:center; justify-content:space-between; }
        .rd-ai-title { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:600; color:#a78bfa; }
        .rd-ai-content { font-size:14px; line-height:1.75; color:#d1d5db; margin-top:16px; white-space:pre-wrap; }
        .rd-ai-empty { font-size:13px; color:#6b7280; margin-top:8px; }
        @media(max-width:700px){ .rd-grid{grid-template-columns:1fr;} .rd-main{padding:16px;} }
      `}</style>

      <div className="rd">
        <div className="rd-topbar">
          <button className="rd-back" onClick={onBack}>
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <div className="rd-course">{round.course_name}</div>
            <div className="rd-date">{format(parseISO(round.played_at), "EEEE, MMMM d, yyyy")}</div>
          </div>
        </div>

        <div className="rd-main">
          {/* Meta chips */}
          <div className="rd-meta">
            <div className="rd-chip"><span>Score</span>{round.total_score}</div>
            {round.score_differential != null && <div className="rd-chip"><span>Differential</span>{round.score_differential}</div>}
            {round.total_putts != null && <div className="rd-chip"><span>Putts</span>{round.total_putts}</div>}
            {round.gir_percentage != null && <div className="rd-chip"><span>GIR</span>{round.gir_percentage}%</div>}
            {round.fir_percentage != null && <div className="rd-chip"><span>FIR</span>{round.fir_percentage}%</div>}
            {round.course_rating && round.slope_rating && (
              <div className="rd-chip"><span>Rating / Slope</span>{round.course_rating} / {round.slope_rating}</div>
            )}
            {round.weather_conditions && <div className="rd-chip"><span>Weather</span>{round.weather_conditions}</div>}
          </div>

          {/* AI Insight */}
          <div className="rd-ai">
            <div className="rd-ai-header">
              <div className="rd-ai-title"><Brain size={16} /> Claude Coaching</div>
              <button
                className="btn btn-ai"
                style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"8px 16px", borderRadius:8, fontSize:13, fontWeight:500, background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", border:"none", cursor:aiLoading?"not-allowed":"pointer", opacity:aiLoading?0.6:1, fontFamily:"inherit" }}
                onClick={handleAnalyze}
                disabled={aiLoading || round.holes.length === 0}
              >
                {aiLoading ? <><Loader2 size={13} /> Analyzing…</> : insight ? "Regenerate" : "Analyze round"}
              </button>
            </div>
            {insight
              ? <div className="rd-ai-content">{insight.content}</div>
              : <div className="rd-ai-empty">
                  {round.holes.length === 0
                    ? "This round has no hole data. Add per-hole scores to unlock AI coaching."
                    : "Click 'Analyze round' for personalized feedback on this round from Claude."}
                </div>
            }
          </div>

          {/* Charts + scorecard */}
          {round.holes.length > 0 && (
            <div className="rd-grid">
              <div className="rd-card">
                <div className="rd-card-title">Score by hole</div>
                <div className="rd-card-sub">Strokes vs par</div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="hole" tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#1e1e24", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: "#9ca3af" }}
                      formatter={(v: any, _: any, props: any) => [
                        `${v} strokes (${props.payload.label})`, ""
                      ]}
                    />
                    <Bar dataKey="strokes" radius={[3, 3, 0, 0]}>
                      {chartData.map((d, i) => (
                        <Cell key={i} fill={getScoreColor(d.label)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rd-card">
                <div className="rd-card-title">Scorecard</div>
                <div className="rd-card-sub">Hole-by-hole detail</div>
                <table className="scorecard">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Par</th>
                      <th>Score</th>
                      <th>Putts</th>
                      <th>GIR</th>
                      <th>FWY</th>
                    </tr>
                  </thead>
                  <tbody>
                    {round.holes.map(h => (
                      <tr key={h.hole_number}>
                        <td style={{ color: "#6b7280" }}>{h.hole_number}</td>
                        <td style={{ color: "#6b7280" }}>{h.par}</td>
                        <td className="score-cell" style={{ color: getScoreColor(h.score_label) }}>
                          {h.strokes}
                        </td>
                        <td style={{ color: "#9ca3af" }}>{h.putts ?? "—"}</td>
                        <td>
                          {h.gir != null
                            ? <span className="gir-dot" style={{ background: h.gir ? "#4ade80" : "#374151" }} />
                            : <span style={{ color:"#4b5563" }}>—</span>}
                        </td>
                        <td>
                          {h.par === 3 ? <span style={{ color:"#4b5563" }}>N/A</span>
                            : h.fairway_hit != null
                              ? <span className="fwy-dot" style={{ background: h.fairway_hit ? "#4ade80" : "#374151" }} />
                              : <span style={{ color:"#4b5563" }}>—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
