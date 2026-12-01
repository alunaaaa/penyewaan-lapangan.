
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { api } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Memeriksa sesi login
  useEffect(() => {
    async function checkLogin() {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const result = await api.me();
        setUser(result.user);
      } catch (error) {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    checkLogin();
  }, []);

  // Login
  async function login(email, password) {
    const result = await api.login({
      email,
      password,
    });

    localStorage.setItem("token", result.token);
    setUser(result.user);

    return {
      success: true,
      role: result.user.role,
    };
  }

  // Registrasi
  async function register(nama, username, email, password, nomor) {
    const result = await api.register({
      nama,
      username,
      email,
      password,
      nomor,
    });

    return {
      success: true,
      message: result.message,
    };
  }

  // Logout
  function logout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
