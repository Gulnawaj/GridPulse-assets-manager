import React, { createContext, useContext, useMemo, useState } from "react";

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const showToast = (message, type = "success") => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, message, type }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3000);
  };
  const value = useMemo(() => showToast, []);
  return <ToastContext.Provider value={value}>{children}<div className="toasts" aria-live="polite">{toasts.map((toast) => <div className={`toast ${toast.type}`} key={toast.id}>{toast.message}</div>)}</div></ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);
