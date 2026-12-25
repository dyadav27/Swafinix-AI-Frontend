export const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || (import.meta.env.DEV
  ? "http://localhost:8000"
  : "https://swafinix-homes-api.onrender.com");
