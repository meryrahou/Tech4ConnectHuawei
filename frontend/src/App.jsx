import React, { useState } from 'react';
import {
  LayoutDashboard,
  Activity,
  Settings,
  Bell,
  Search,
  Zap,
  Clock,
  ShieldAlert,
  LayoutPanelLeft,
  CalendarCheck2,
  Menu,
  X
} from 'lucide-react';
import Overview from './pages/Overview';
import PredictiveMaintenance from './pages/PredictiveMaintenance';
import AIStrategy from './pages/AIStrategy';
import ReschedulingHub from './pages/ReschedulingHub';

const Layout = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const tabs = [
    { id: 'overview', label: 'System Overview', icon: LayoutDashboard },
    { id: 'maintenance', label: 'Predictive Maintenance', icon: Activity },
    { id: 'strategy', label: 'AI Strategy', icon: LayoutPanelLeft },
    { id: 'rescheduling', label: 'Rescheduling Hub', icon: CalendarCheck2 },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <Overview />;
      case 'maintenance': return <PredictiveMaintenance />;
      case 'strategy': return <AIStrategy />;
      case 'rescheduling': return <ReschedulingHub />;
      default: return <Overview />;
    }
  };

  return (
    <div className="min-h-screen bg-gridz-bg flex flex-col">
      {/* Header */}
      <header className="h-20 bg-white border-b border-gridz-border px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 flex items-center justify-center">
            <img src="/Logo.svg" alt="Logo" className="w-full h-full object-contain drop-shadow-sm animate-spin-slow" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight text-brand-deep">Gridz AI</h1>
            <p className="text-xs text-gridz-muted">Smart Grid Management</p>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center bg-slate-100/50 p-1.5 rounded-full border border-slate-200">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={activeTab === tab.id ? "nav-item-active" : "nav-item"}
            >
              <tab.icon size={18} />
              <span className="text-sm">{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center bg-slate-100 rounded-full px-4 py-2 border border-slate-200 focus-within:ring-2 focus-within:ring-brand-light transition-all">
            <Search size={18} className="text-gridz-muted" />
            <input
              type="text"
              placeholder="Search by ID, name or sector..."
              className="bg-transparent border-none outline-none ml-2 text-sm w-48"
            />
          </div>
          <button className="p-2.5 rounded-full hover:bg-slate-100 text-gridz-muted transition-colors relative">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
          </button>
          <div className="flex items-center gap-3 pl-2 ml-2 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gridz-text">Nibras Bouzidi</p>
              <p className="text-[10px] text-brand font-medium">Administrator</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden border-2 border-white shadow-sm">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="User" />
            </div>
          </div>
          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-slate-100"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        {renderContent()}
      </main>

      {/* Mobile Nav Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="absolute right-0 top-0 bottom-0 w-64 bg-white shadow-xl p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-6">Navigation</h2>
            <div className="flex flex-col gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setIsMobileMenuOpen(false); }}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${activeTab === tab.id ? 'bg-brand/10 text-brand' : 'hover:bg-slate-50'}`}
                >
                  <tab.icon size={20} />
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
