import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis,
  Radar, BarChart, Bar, Cell,
} from "recharts";
import { format, parseISO } from "date-fns";
import {
  Flag, TrendingDown, TrendingUp, Minus, Brain, Plus,
  ChevronRight, Loader2, Target, Activity, Award, LogOut,
} from "lucide-react";
import { api } from "../lib/api";
import { LogRoundModal } from "./LogRoundModal";
import { RoundDetail } from "./RoundDetail";
import type { RoundSummary, TrendStats } from "../types";

const PAR = 72;

function StatCard({
  label, value, sub, icon: Icon, trend,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  trend?: "up" | "down" | "neutral";
}) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendColor =
    trend === "up" ? "#22c55e" : trend === "down" ? "#ef4444" : "#6b7280";
  return (
    <div className="stat-card">
      <div className="stat-header">
        <Icon size={16} className="stat-icon" />
        <span className="stat-label">{label}</span>
        {trend && <TrendIcon size={14} style={{ color: trendColor, marginLeft: "auto" }} />}
      </div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const diff = score - PAR;
  let cls = "badge-par";
  let label = "E";
  if (diff < 0) { cls = "badge-under"; label = `${diff}`; }
  else if (diff > 0) { cls = "badge-over"; label = `+${diff}`; }
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function Dashboard() {
  const [rounds, setRounds] = useState<RoundSummary[]>([]);
  const [trends, setTrends] = useState<TrendStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedRoundId, setSelectedRoundId] = useState<number | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [r, t] = await Promise.allSettled([
        api.getRounds(20),
        api.getTrends(10),
      ]);
      if (r.status === "fulfilled") setRounds(r.value);
      if (t.status === "fulfilled") setTrends(t.value);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleAnalyzeTrends = async () => {
    setAiLoading(true);
    setAiInsight(null);
    try {
      const insight = await api.analyzeTrends(10);
      setAiInsight(insight.content);
    } catch {
      setAiInsight("Could not generate insight. Make sure you have at least 3 rounds logged.");
    } finally {
      setAiLoading(false);
    }
  };

  const chartData = [...rounds]
    .reverse()
    .map((r) => ({
      date: format(parseISO(r.played_at), "MMM d"),
      score: r.total_score,
      diff: r.score_differential,
      gir: r.gir_percentage,
      putts: r.total_putts,
    }));

  const radarData = trends
    ? [
        { stat: "GIR %", value: trends.avg_gir_pct ?? 0, max: 100 },
        { stat: "FIR %", value: trends.avg_fir_pct ?? 0, max: 100 },
        { stat: "Putts", value: Math.max(0, 100 - ((trends.avg_putts ?? 36) - 26) * 5), max: 100 },
        { stat: "Scoring", value: Math.max(0, 100 - (trends.scoring_avg - 70) * 3), max: 100 },
        { stat: "Consistency", value: Math.max(0, 100 - (trends.worst_score - trends.best_score) * 3), max: 100 },
      ]
    : [];

  if (selectedRoundId) {
    return (
      <RoundDetail
        roundId={selectedRoundId}
        onBack={() => setSelectedRoundId(null)}
      />
    );
  }

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0a0a; }

        .dashboard {
          min-height: 100vh;
          background: #0d0d0f;
          color: #e8e6e0;
          font-family: 'DM Sans', 'Segoe UI', system-ui, sans-serif;
        }

        .topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 32px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          background: rgba(13,13,15,0.95);
          position: sticky;
          top: 0;
          z-index: 10;
          backdrop-filter: blur(12px);
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 18px;
          font-weight: 600;
          color: #e8e6e0;
          letter-spacing: -0.3px;
        }

        .logo-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #4ade80;
        }

        .topbar-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          border: none;
          cursor: pointer;
          transition: all 0.15s;
          font-family: inherit;
        }

        .btn-primary {
          background: #4ade80;
          color: #0a0a0a;
        }
        .btn-primary:hover { background: #22c55e; }

        .btn-ghost {
          background: transparent;
          color: #9ca3af;
          border: 1px solid rgba(255,255,255,0.08);
        }
        .btn-ghost:hover { color: #e8e6e0; border-color: rgba(255,255,255,0.15); }

        .btn-ai {
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          color: #fff;
        }
        .btn-ai:hover { opacity: 0.9; }
        .btn-ai:disabled { opacity: 0.5; cursor: not-allowed; }

        .main {
          max-width: 1280px;
          margin: 0 auto;
          padding: 32px;
        }

        .section-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #6b7280;
          margin-bottom: 16px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 32px;
        }

        .stat-card {
          background: #161619;
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px;
          padding: 20px;
          transition: border-color 0.15s;
        }
        .stat-card:hover { border-color: rgba(255,255,255,0.12); }

        .stat-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }

        .stat-icon { color: #6b7280; }
        .stat-label { font-size: 12px; color: #6b7280; font-weight: 500; }

        .stat-value {
          font-size: 28px;
          font-weight: 600;
          letter-spacing: -0.5px;
          color: #e8e6e0;
          line-height: 1;
          margin-bottom: 4px;
        }

        .stat-sub { font-size: 12px; color: #6b7280; }

        .charts-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 16px;
          margin-bottom: 32px;
        }

        .chart-card {
          background: #161619;
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px;
          padding: 24px;
        }

        .chart-title {
          font-size: 14px;
          font-weight: 600;
          color: #e8e6e0;
          margin-bottom: 4px;
        }

        .chart-sub {
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 20px;
        }

        .rounds-card {
          background: #161619;
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 32px;
        }

        .rounds-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }

        .round-row {
          display: flex;
          align-items: center;
          padding: 12px 16px;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.1s;
          border: 1px solid transparent;
        }
        .round-row:hover {
          background: rgba(255,255,255,0.03);
          border-color: rgba(255,255,255,0.06);
        }

        .round-course {
          font-size: 14px;
          font-weight: 500;
          color: #e8e6e0;
          flex: 1;
        }

        .round-date {
          font-size: 12px;
          color: #6b7280;
          margin-right: 24px;
        }

        .round-stats {
          display: flex;
          gap: 20px;
          margin-right: 16px;
          font-size: 12px;
          color: #9ca3af;
        }

        .round-stat-item { display: flex; gap: 4px; }
        .round-stat-item strong { color: #e8e6e0; font-weight: 500; }

        .badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 52px;
          height: 26px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .badge-under { background: rgba(74,222,128,0.12); color: #4ade80; }
        .badge-over  { background: rgba(239,68,68,0.12);  color: #ef4444; }
        .badge-par   { background: rgba(156,163,175,0.12); color: #9ca3af; }

        .ai-card {
          background: #161619;
          border: 1px solid rgba(99,102,241,0.25);
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 32px;
        }

        .ai-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
        }

        .ai-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 600;
          color: #a78bfa;
        }

        .ai-content {
          font-size: 14px;
          line-height: 1.75;
          color: #d1d5db;
          white-space: pre-wrap;
          margin-top: 16px;
        }

        .ai-placeholder {
          font-size: 13px;
          color: #6b7280;
          margin-top: 8px;
        }

        .empty-state {
          text-align: center;
          padding: 48px;
          color: #6b7280;
        }

        .empty-state h3 { font-size: 16px; margin-bottom: 8px; color: #9ca3af; }
        .empty-state p { font-size: 13px; margin-bottom: 20px; }

        .trend-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
        }
        .trend-improving { background: rgba(74,222,128,0.1); color: #4ade80; }
        .trend-declining { background: rgba(239,68,68,0.1); color: #ef4444; }
        .trend-stable    { background: rgba(156,163,175,0.1); color: #9ca3af; }

        .loading-overlay {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 80px;
          color: #6b7280;
          gap: 10px;
          font-size: 14px;
        }

        @media (max-width: 900px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .charts-grid { grid-template-columns: 1fr; }
          .main { padding: 16px; }
        }
      `}</style>

      <div className="dashboard">
        <div className="topbar">
          <div className="logo">
            <div className="logo-dot" />
            Fairway
          </div>
          <div className="topbar-actions">
            <button className="btn btn-ghost" onClick={() => {
              localStorage.removeItem("token");
              window.location.reload();
            }}>
              <LogOut size={14} /> Sign out
            </button>
            <button className="btn btn-primary" onClick={() => setShowLogModal(true)}>
              <Plus size={14} /> Log Round
            </button>
          </div>
        </div>

        <div className="main">
          {loading ? (
            <div className="loading-overlay">
              <Loader2 size={18} className="spin" /> Loading your stats…
            </div>
          ) : (
            <>
              {/* Stats grid */}
              <div className="section-label">Overview</div>
              <div className="stats-grid">
                <StatCard
                  label="Scoring avg"
                  value={trends?.scoring_avg.toFixed(1) ?? "—"}
                  sub={trends ? `${trends.rounds_analyzed} rounds` : "No rounds yet"}
                  icon={Flag}
                  trend={
                    trends?.trend_direction === "improving" ? "up" :
                    trends?.trend_direction === "declining" ? "down" : "neutral"
                  }
                />
                <StatCard
                  label="Handicap index"
                  value={trends?.handicap_estimate != null ? trends.handicap_estimate.toFixed(1) : "—"}
                  sub="WHS estimate"
                  icon={Award}
                />
                <StatCard
                  label="Avg GIR"
                  value={trends?.avg_gir_pct != null ? `${trends.avg_gir_pct.toFixed(1)}%` : "—"}
                  sub="Greens in regulation"
                  icon={Target}
                />
                <StatCard
                  label="Avg putts"
                  value={trends?.avg_putts?.toFixed(1) ?? "—"}
                  sub="Per round"
                  icon={Activity}
                />
              </div>

              {/* Charts */}
              {chartData.length >= 2 && (
                <>
                  <div className="section-label" style={{ marginTop: 8 }}>Trends</div>
                  <div className="charts-grid">
                    <div className="chart-card">
                      <div className="chart-title">Score history</div>
                      <div className="chart-sub">Strokes per round</div>
                      <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                          <XAxis dataKey="date" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} domain={["dataMin - 2", "dataMax + 2"]} />
                          <Tooltip
                            contentStyle={{ background: "#1e1e24", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, fontSize: 12 }}
                            labelStyle={{ color: "#9ca3af" }}
                            itemStyle={{ color: "#4ade80" }}
                          />
                          <Line type="monotone" dataKey="score" stroke="#4ade80" strokeWidth={2} dot={{ fill: "#4ade80", r: 3 }} activeDot={{ r: 5 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="chart-card">
                      <div className="chart-title">Game profile</div>
                      <div className="chart-sub">Performance radar</div>
                      <ResponsiveContainer width="100%" height={200}>
                        <RadarChart data={radarData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                          <PolarGrid stroke="rgba(255,255,255,0.08)" />
                          <PolarAngleAxis dataKey="stat" tick={{ fill: "#6b7280", fontSize: 11 }} />
                          <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} strokeWidth={1.5} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </>
              )}

              {/* AI Insight card */}
              <div className="section-label" style={{ marginTop: 8 }}>AI Coach</div>
              <div className="ai-card">
                <div className="ai-header">
                  <div className="ai-title">
                    <Brain size={16} />
                    Claude Trend Analysis
                  </div>
                  <button
                    className="btn btn-ai"
                    onClick={handleAnalyzeTrends}
                    disabled={aiLoading || rounds.length < 3}
                  >
                    {aiLoading ? <><Loader2 size={13} /> Analyzing…</> : "Run analysis"}
                  </button>
                </div>
                {aiInsight ? (
                  <div className="ai-content">{aiInsight}</div>
                ) : (
                  <div className="ai-placeholder">
                    {rounds.length < 3
                      ? "Log at least 3 rounds to unlock AI coaching insights."
                      : "Click 'Run analysis' to get a coaching breakdown of your recent rounds powered by Claude."}
                  </div>
                )}
              </div>

              {/* Rounds list */}
              <div className="section-label" style={{ marginTop: 8 }}>Round history</div>
              <div className="rounds-card">
                <div className="rounds-header">
                  <div>
                    <div className="chart-title">Recent rounds</div>
                    <div className="chart-sub">{rounds.length} rounds logged</div>
                  </div>
                  {trends && (
                    <span className={`trend-pill trend-${trends.trend_direction}`}>
                      {trends.trend_direction === "improving" ? <TrendingDown size={12} /> :
                       trends.trend_direction === "declining" ? <TrendingUp size={12} /> :
                       <Minus size={12} />}
                      {trends.trend_direction}
                    </span>
                  )}
                </div>

                {rounds.length === 0 ? (
                  <div className="empty-state">
                    <h3>No rounds yet</h3>
                    <p>Log your first round to start tracking your game.</p>
                    <button className="btn btn-primary" onClick={() => setShowLogModal(true)}>
                      <Plus size={14} /> Log first round
                    </button>
                  </div>
                ) : (
                  rounds.map((r) => (
                    <div
                      key={r.id}
                      className="round-row"
                      onClick={() => setSelectedRoundId(r.id)}
                    >
                      <div>
                        <div className="round-course">{r.course_name}</div>
                        <div className="round-date">{format(parseISO(r.played_at), "MMMM d, yyyy")}</div>
                      </div>
                      <div className="round-stats">
                        {r.gir_percentage != null && (
                          <div className="round-stat-item">GIR <strong>{r.gir_percentage}%</strong></div>
                        )}
                        {r.total_putts != null && (
                          <div className="round-stat-item">Putts <strong>{r.total_putts}</strong></div>
                        )}
                        {r.score_differential != null && (
                          <div className="round-stat-item">Diff <strong>{r.score_differential}</strong></div>
                        )}
                      </div>
                      <ScoreBadge score={r.total_score} />
                      <ChevronRight size={16} style={{ color: "#6b7280", marginLeft: 12 }} />
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showLogModal && (
        <LogRoundModal
          onClose={() => setShowLogModal(false)}
          onSuccess={() => { setShowLogModal(false); loadData(); }}
        />
      )}
    </>
  );
}
