import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Применяем сохранённую тему до рендера
import "./lib/theme-store";

import { AuthProvider } from "./context/AuthContext";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
