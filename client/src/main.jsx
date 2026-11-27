import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import { ToastProvider } from "./components/Toast.jsx";
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, placeholderData: (previousData) => previousData } } });
createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={queryClient}><ToastProvider><BrowserRouter><App /></BrowserRouter></ToastProvider></QueryClientProvider>,
);
