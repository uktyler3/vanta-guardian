import axios from 'axios';

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
export const api = axios.create({ baseURL: API, withCredentials: true });

export function errorMessage(e) {
  const detail = e?.response?.data?.detail;
  if (detail == null) return e?.message || 'Something went wrong. Please try again.';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d) => (d && typeof d.msg === 'string' ? d.msg.replace(/^Value error, /, '') : JSON.stringify(d))).join(' ');
  if (typeof detail.msg === 'string') return detail.msg;
  return String(detail);
}

export function downloadFile(name, content, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
