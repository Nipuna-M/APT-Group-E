
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { api, getStoredToken, setStoredToken } from "@/lib/api";
import type { User } from "@/types";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (payload: {
    username: string;
    password: string;
    fullName: string;
    studentOrStaffId: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      const token = getStoredToken();

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await api.me();
        if (active) setUser(response.user);
      } catch {
        setStoredToken(null);
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    checkAuthentication();

    return () => {
      active = false;
    };
  }, []);

  async function login(
    username: string,
    password: string
  ): Promise<User> {
    const response = await api.login(username, password);

    setStoredToken(response.token);
    setUser(response.user);

    return response.user;
  }

  async function register(payload: {
    username: string;
    password: string;
    fullName: string;
    studentOrStaffId: string;
  }): Promise<User> {
    const response = await api.register(payload);

    setStoredToken(response.token);
    setUser(response.user);

    return response.user;
  }

  async function logout(): Promise<void> {
    try {
      await api.logout();
    } catch {
      // Clear local authentication even if the server request fails.
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
