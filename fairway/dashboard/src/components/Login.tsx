import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../App";

export function Login() {
  const { login } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === "register") {
        await api.register(username, email, password);
      }
      const { access_token } = await api.login(username, password);
      login(access_token);
    } catch (e: any) {
      setError(e.message ?? "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .login-page {
          min-height: 100vh;
          background: #0d0d0f;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'DM Sans', system-ui, sans-serif;
        }
        .login-box {
          background: #161619;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          padding: 40px;
          width: 100%;
          max-width: 380px;
        }
        .login-logo {
          display: flex; align-items: center; gap: 10px;
          font-size: 22px; font-weight: 700; color: #e8e6e0;
          margin-bottom: 8px;
        }
        .login-logo-dot { width: 10px; height: 10px; border-radius: 50%; background: #4ade80; }
        .login-tagline { font-size: 13px; color: #6b7280; margin-bottom: 32px; }
        .login-tabs {
          display: flex; gap: 4px;
          background: #0d0d0f;
          border-radius: 8px;
          padding: 4px;
          margin-bottom: 24px;
        }
        .login-tab {
          flex: 1; padding: 8px; border: none; border-radius: 6px;
          font-size: 13px; font-weight: 500; cursor: pointer;
          font-family: inherit; transition: all 0.15s;
        }
        .login-tab.active { background: #161619; color: #e8e6e0; }
        .login-tab:not(.active) { background: transparent; color: #6b7280; }
        .login-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
        .login-label { font-size: 12px; font-weight: 500; color: #9ca3af; }
        .login-input {
          background: #0d0d0f;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          padding: 10px 14px;
          color: #e8e6e0;
          font-size: 14px;
          font-family: inherit;
          outline: none;
        }
        .login-input:focus { border-color: rgba(74,222,128,0.4); }
        .login-btn {
          width: 100%; padding: 12px; border: none; border-radius: 8px;
          background: #4ade80; color: #0a0a0a; font-size: 14px;
          font-weight: 600; cursor: pointer; margin-top: 8px;
          font-family: inherit; display: flex; align-items: center;
          justify-content: center; gap: 8px; transition: background 0.15s;
        }
        .login-btn:hover { background: #22c55e; }
        .login-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .login-error {
          background: rgba(239,68,68,0.1);
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 8px; padding: 10px 14px;
          font-size: 13px; color: #f87171; margin-top: 12px;
        }
      `}</style>
      <div className="login-page">
        <div className="login-box">
          <div className="login-logo">
            <div className="login-logo-dot" />
            Fairway
          </div>
          <div className="login-tagline">AI-powered golf performance tracking</div>

          <div className="login-tabs">
            <button className={`login-tab ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>Sign in</button>
            <button className={`login-tab ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>Register</button>
          </div>

          <div className="login-field">
            <label className="login-label">Username</label>
            <input className="login-input" value={username} onChange={e => setUsername(e.target.value)} placeholder="ben" onKeyDown={e => e.key === "Enter" && handleSubmit()} />
          </div>

          {mode === "register" && (
            <div className="login-field">
              <label className="login-label">Email</label>
              <input className="login-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ben@example.com" />
            </div>
          )}

          <div className="login-field">
            <label className="login-label">Password</label>
            <input className="login-input" type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSubmit()} />
          </div>

          <button className="login-btn" onClick={handleSubmit} disabled={loading}>
            {loading ? <><Loader2 size={14} /> {mode === "login" ? "Signing in…" : "Creating account…"}</> : mode === "login" ? "Sign in" : "Create account"}
          </button>

          {error && <div className="login-error">{error}</div>}
        </div>
      </div>
    </>
  );
}
