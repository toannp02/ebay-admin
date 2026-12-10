// Normalize REACT_APP_API_URL whether or not it includes a trailing "/api"
const rawBase = (process.env.REACT_APP_API_URL || "http://localhost:9999").replace(/\/+$/, "");
const API_BASE_URL = rawBase.endsWith("/api") ? rawBase.slice(0, -4) : rawBase;
const BACKEND_API_URI = `${API_BASE_URL}/api`;

export {
  API_BASE_URL,
  BACKEND_API_URI,
};
