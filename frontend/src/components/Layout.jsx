import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Library, ScanSearch, Orbit } from 'lucide-react';

const Layout = () => {
  const navItems = [
    { to: "/", icon: <LayoutDashboard size={20} />, label: "Command Center" },
    { to: "/library", icon: <Library size={20} />, label: "Vault" },
    { to: "/scan", icon: <ScanSearch size={20} />, label: "Deep Scan Engine" },
  ];

  return (
    <div className="flex h-screen overflow-hidden text-text-main relative selection:bg-primary/30">
      {/* Animated Space Background Stars (Subtle effect) */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '60px 60px' }}></div>

      {/* Sidebar */}
      <div className="w-72 m-4 mr-0 glass-panel flex flex-col z-10 relative overflow-hidden">
        {/* Glow effect inside sidebar */}
        <div className="absolute top-[-50px] left-[-50px] w-32 h-32 bg-primary/20 rounded-full blur-[50px]"></div>

        <div className="p-8 flex items-center gap-4 relative z-10">
          <div className="p-2.5 bg-gradient-to-br from-[#2D72FF] to-primary rounded-2xl shadow-[0_0_15px_rgba(0,240,255,0.4)]">
            <Orbit size={28} className="text-white animate-[spin_10s_linear_infinite]" />
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold font-display tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">
              COPY<span className="text-primary">RIGHT</span>
            </span>
            <span className="text-[10px] uppercase tracking-[0.3em] text-primary mt-1 font-mono">Aegis Protocol</span>
          </div>
        </div>
        
        <div className="flex-1 px-4 py-6 space-y-3 relative z-10">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 group ${
                  isActive 
                    ? 'active bg-gradient-to-r from-primary/20 to-transparent border-l-4 border-primary text-white shadow-[inset_0_0_20px_rgba(0,240,255,0.1)]' 
                    : 'text-text-sub hover:bg-white/5 hover:text-white border-l-4 border-transparent'
                }`
              }
            >
              <div className="text-text-sub group-hover:text-primary transition-colors group-[.active]:text-primary">
                {item.icon}
              </div>
              <span className="font-display tracking-wider text-xs uppercase font-semibold">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        <main className="flex-1 overflow-auto">
          <div className="p-10 max-w-7xl mx-auto min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
