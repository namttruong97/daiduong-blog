import { useEffect, useState } from 'react';

interface HealthStatus {
  status: string;
  app: string;
}

export default function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthStatus>;
      })
      .then(setHealth)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-xl">
        <h1 className="text-3xl font-bold tracking-tight text-sky-400">
          daiduong-blog
        </h1>
        <p className="mt-2 text-slate-400">
          FastAPI + SQLite + React + TypeScript + Vite + Tailwind CSS
        </p>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
          <div className="text-slate-400">API Status</div>
          {health ? (
            <div className="mt-1 font-mono text-emerald-400">
              {health.status} ({health.app})
            </div>
          ) : error ? (
            <div className="mt-1 font-mono text-rose-400">Error: {error}</div>
          ) : (
            <div className="mt-1 font-mono text-slate-500">Checking...</div>
          )}
        </div>
      </div>
    </main>
  );
}
