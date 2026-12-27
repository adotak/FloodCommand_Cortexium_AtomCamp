'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import AgentFeed from '@/components/AgentFeed';
import StatsPanel from '@/components/StatsPanel';
import DemoButton from '@/components/DemoButton';
import { API_URL } from '@/lib/api';

// Map must be dynamically imported because it relies on the window object
const MapComponent = dynamic(() => import('@/components/Map'), { ssr: false });

export default function Dashboard() {
  const [victims, setVictims] = useState<any[]>([]);
  const [online, setOnline] = useState(true);
  const [stats, setStats] = useState({
    totalVictims: 0,
    totalDispatched: 0,
    averageETA: 0,
    activeNGOs: 0,
  });

  const fetchVictims = async () => {
    try {
      const res = await fetch(`${API_URL}/api/victims`);
      if (!res.ok) throw new Error(`Backend answered ${res.status}`);
      const data = await res.json();
      setVictims(data);

      const statsRes = await fetch(`${API_URL}/api/stats`);
      const statsData = await statsRes.json();
      setStats(statsData);
      setOnline(true);
    } catch (error) {
      console.error('Error fetching API:', error);
      setOnline(false);
    }
  };

  useEffect(() => {
    // The backend speaks plain WebSocket (not Socket.IO). New victims arrive here at once;
    // the poll below covers any time the connection is down.
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const connect = () => {
      socket = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/ws`);
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'victim_added') {
          const victim = { ...message.data, id: message.data.victim_id };
          setVictims((prev) => [victim, ...prev.filter((v) => v.id !== victim.id)]);
        }
      };
      socket.onclose = () => {
        if (!closed) retry = setTimeout(connect, 5000);
      };
    };

    connect();
    fetchVictims();
    const interval = setInterval(fetchVictims, 5000);

    return () => {
      closed = true;
      clearInterval(interval);
      clearTimeout(retry);
      socket?.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0F1C] text-slate-200 p-6 font-sans relative overflow-hidden">
      {/* Dynamic Background Blurs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-600/30 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <header className="mb-8 flex flex-wrap gap-4 items-center justify-between border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 mb-2">
              FloodCommand
            </h1>
            <p className="text-slate-400 font-medium">
              Autonomous Disaster Response System
            </p>
          </div>
          <div className="flex items-center gap-3 bg-slate-800/50 px-4 py-2 rounded-full border border-slate-700/50 backdrop-blur-md">
            <span className="relative flex h-3 w-3">
              {online && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${online ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
            </span>
            <span className={`text-sm font-semibold tracking-wide ${online ? 'text-emerald-400' : 'text-red-400'}`}>
              {online ? 'SYSTEM ACTIVE' : 'BACKEND OFFLINE'}
            </span>
          </div>
        </header>

        {/* Demo Controls */}
        <DemoButton onVictimAdded={fetchVictims} />

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-8">
          {/* Stats - Left Col */}
          <div className="lg:col-span-1">
            <StatsPanel stats={stats} />
          </div>

          {/* Map - Middle Col */}
          <div className="lg:col-span-3">
            <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-1 shadow-2xl h-full min-h-[600px] relative overflow-hidden group">
               <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none z-10" />
               <MapComponent victims={victims} />
            </div>
          </div>
        </div>

        {/* Feed - Bottom */}
        <div className="mt-6">
          <AgentFeed victims={victims} />
        </div>
      </div>
    </div>
  );
}
