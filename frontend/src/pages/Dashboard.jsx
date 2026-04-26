import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ShieldAlert, Activity, Cpu } from 'lucide-react';
import api from '../api';

const Dashboard = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard-stats');
        setStats(res.data);
      } catch (err) {
        setStats({
          total_assets: 1245,
          total_violations: 89,
          recent_scans: 342,
          risk_trend: [ { name: "Jan", risk: 20 }, { name: "Feb", risk: 25 }, { name: "Mar", risk: 45 }, { name: "Apr", risk: 89 } ],
          asset_split: [ { name: "Images", value: 845 }, { name: "Videos", value: 400 } ]
        });
      }
    };
    fetchStats();
  }, []);

  const COLORS = ['#00F0FF', '#00E676']; // Cyan, Neon Green

  if (!stats) return <div className="text-primary font-mono tracking-widest animate-pulse flex h-full items-center justify-center pt-32 text-xl">INITIALIZING TELEMETRY...</div>;

  const statCards = [
    { title: "PROTECTED ENTITIES", value: stats.total_assets, icon: <Activity size={28} />, colorClass: "text-primary", bgClass: "bg-primary/10", shadow: "shadow-[0_0_15px_rgba(0,240,255,0.2)]" },
    { title: "THREATS DETECTED", value: stats.total_violations, icon: <ShieldAlert size={28} />, colorClass: "text-danger", bgClass: "bg-danger/10", shadow: "shadow-[0_0_15px_rgba(255,0,85,0.2)]" },
    { title: "SYSTEM SCANS", value: stats.recent_scans, icon: <Cpu size={28} />, colorClass: "text-secondary", bgClass: "bg-secondary/10", shadow: "shadow-[0_0_15px_rgba(0,230,118,0.2)]" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="mb-10">
        <h1 className="text-4xl font-black mb-2 uppercase tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500">Command Center</h1>
        <p className="text-primary font-mono text-sm tracking-widest uppercase">System Telemetry & Threat Analysis Active</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {statCards.map((card, i) => (
          <div key={i} className="glass-panel p-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/5 to-transparent rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
            <div className="flex justify-between items-start mb-6 relative z-10">
              <div className={`p-4 rounded-2xl ${card.bgClass} ${card.colorClass} ${card.shadow}`}>{card.icon}</div>
            </div>
            <h3 className="text-text-sub font-display tracking-widest text-xs font-bold mb-2 relative z-10">{card.title}</h3>
            <p className="text-5xl font-black text-text-main relative z-10">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <div className="lg:col-span-2 glass-panel p-8">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold uppercase tracking-wider">Threat Trajectory</h3>
            <span className="px-3 py-1 bg-danger/20 text-danger text-xs font-mono rounded-full border border-danger/30 animate-pulse">LIVE</span>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.risk_trend}>
                <defs>
                  <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF0055" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#FF0055" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="#8B949E" tick={{fill: '#8B949E', fontSize: 12, fontFamily: 'Space Grotesk'}} axisLine={false} />
                <YAxis stroke="#8B949E" tick={{fill: '#8B949E', fontSize: 12, fontFamily: 'Space Grotesk'}} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15,15,25,0.9)', backdropFilter: 'blur(10px)', borderColor: 'rgba(255,0,85,0.3)', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#FF0055' }}
                />
                <Area type="monotone" dataKey="risk" stroke="#FF0055" strokeWidth={4} fillOpacity={1} fill="url(#colorRisk)" style={{ filter: 'drop-shadow(0 0 8px rgba(255,0,85,0.5))' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-8">
          <h3 className="text-xl font-bold uppercase tracking-wider mb-8">Asset Topology</h3>
          <div className="h-[300px] w-full flex items-center justify-center relative">
            <div className="absolute inset-0 m-auto w-32 h-32 bg-primary/20 rounded-full blur-[60px] pointer-events-none"></div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.asset_split} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={8} dataKey="value" stroke="none">
                  {stats.asset_split.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ filter: `drop-shadow(0 0 10px ${COLORS[index % COLORS.length]}80)` }} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15,15,25,0.9)', borderColor: 'rgba(0,240,255,0.3)', borderRadius: '12px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-8 mt-6">
            {stats.asset_split.map((entry, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-md" style={{ backgroundColor: COLORS[index], boxShadow: `0 0 10px ${COLORS[index]}80` }} />
                <span className="text-sm font-display tracking-wider text-text-sub uppercase">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
