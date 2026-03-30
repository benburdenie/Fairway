import { useState, createContext, useContext, useEffect } from "react";
import { Dashboard } from "./components/Dashboard";
import { Login } from "./components/Login";
import { api } from "./lib/api";
import type { User } from "./types";

interface AuthCtx {
  user: User | null;
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx>({
  user: null, token: null, login: () => {}, logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [user, setUser] = useState<User | null>(null);

  const login = (t: string) => {
    localStorage.setItem("token", t);
    setToken(t);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {token ? <Dashboard /> : <Login />}
    </AuthContext.Provider>
  );
}
