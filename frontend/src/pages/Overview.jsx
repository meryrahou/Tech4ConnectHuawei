import React, { useState, useEffect } from 'react';
import {
    TrendingUp,
    TrendingDown,
    AlertCircle,
    Zap,
    Wind,
    Sun,
    ArrowRight,
    Filter,
    Plus,
    FileText,
    Clock,
    Activity,
    Settings,
    Layers,
    Cpu
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { getForecastKpis, getNetworkQuality } from '../utils/api';

const SITES = {
    'algiers': { id: 'algiers', name: 'Factory Hub', lat: 36.75, lng: 3.05, status: 'Optimal' },
    'djelfa': { id: 'djelfa', name: 'Djelfa Solar Farm', lat: 34.67, lng: 3.25, status: 'Warning' },
    'biskra': { id: 'biskra', name: 'Biskra Energy Port', lat: 34.85, lng: 5.73, status: 'Optimal' }
};

const Dashboard = () => {
    const [aiData, setAiData] = useState({
        stats: null,
        chart_data: [],
        alerts: [],
        loading: true,
        error: null
    });

    const [networkQuality, setNetworkQuality] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [forecastRes, networkRes] = await Promise.all([
                    getForecastKpis(),
                    getNetworkQuality()
                ]);
                
                setAiData({
                    stats: forecastRes.data.stats,
                    chart_data: forecastRes.data.chart_data,
                    alerts: forecastRes.data.alerts,
                    loading: false,
                    error: null
                });
                
                setNetworkQuality(networkRes.data);
            } catch (err) {
                console.error("Error fetching Dashboard data:", err);
                setAiData(prev => ({ ...prev, loading: false, error: "Failed to load AI data" }));
            }
        };
        
        // Fetch immediately on mount
        fetchData();

        // Set up a polling interval every 10 seconds to simulate a live data feed (faster for AE)
        const intervalId = setInterval(fetchData, 10000);

        // Cleanup the interval when the component unmounts
        return () => clearInterval(intervalId);
    }, []);

    const [viewMode, setViewMode] = useState('global'); // 'global' or 'spatial'
    const [selectedSite, setSelectedSite] = useState(SITES['algiers']);

    // Derived gauge state — single source of truth for CO2 card
    const util = aiData.stats ? aiData.stats.utilization_pct : 0;
    const badgeClass = util > 85 ? 'bg-orange-600 shadow-orange-200' : util > 60 ? 'bg-amber-500 shadow-amber-200' : 'bg-emerald-500 shadow-emerald-200';
    const badgeLabel = util > 85 ? 'High Load' : util > 60 ? 'Warning' : 'Safe';

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Top Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-gridz-muted mt-1">Real-time energy grid monitoring & optimization</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="p-2 rounded-xl hover:bg-slate-100 text-gridz-muted border border-gridz-border transition-colors">
                        <Filter size={20} />
                    </button>
                    <button className="btn-primary whitespace-nowrap">
                        <Plus size={18} />
                        <span>Add Widget</span>
                    </button>
                    <button className="px-4 py-2 rounded-lg bg-white border border-gridz-border text-gridz-text font-medium text-sm flex items-center gap-2 hover:bg-slate-50 transition-colors">
                        <FileText size={18} />
                        <span>Create report</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column - Main Content (Map & Forecast) */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Global Operations Hub / Factory Floor Card */}
                    <div className="card bg-white border border-slate-200 shadow-xl group flex flex-col min-h-[700px]">
                        <div className="flex justify-between items-center mb-6 px-4 py-2 border-b border-slate-50 relative z-20 bg-white rounded-t-2xl">
                            <div>
                                <h3 className="font-bold text-lg text-slate-800 tracking-tight">
                                    {viewMode === 'global' ? 'Global Operations Hub' : 'Factory Floor Digital Twin'}
                                </h3>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                                    {viewMode === 'global' ? 'Geographical Site Distribution' : 'Spatial Energy & Status Tracking'}
                                </p>
                            </div>
                            <div className="flex items-center gap-4">
                                {viewMode === 'spatial' && (
                                    <button 
                                        onClick={() => setViewMode('global')}
                                        className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-black uppercase tracking-tighter hover:bg-slate-100 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-sm"
                                    >
                                        <ArrowRight size={14} className="rotate-180" />
                                        Back to Hub
                                    </button>
                                )}
                                <div className="flex gap-3 bg-slate-50/50 px-3 py-2 rounded-xl border border-slate-100">
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]"></div>
                                        <span className="text-[10px] font-black text-slate-500 uppercase">Optimal</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                                        <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.3)]"></div>
                                        <span className="text-[10px] font-black text-slate-500 uppercase">Warning</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                                        <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]"></div>
                                        <span className="text-[10px] font-black text-slate-500 uppercase">Critical</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="relative h-[600px] rounded-b-2xl overflow-hidden bg-slate-50/30">
                            {viewMode === 'global' ? (
                                /* GEOGRAPHICAL MAP VIEW */
                                <div className="relative w-full h-full animate-in fade-in zoom-in-100 duration-1000">
                                    <div 
                                        className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000 opacity-90" 
                                        style={{ backgroundImage: 'url("https://snazzy-maps-cdn.azureedge.net/assets/72543-assassins-creed-iv.png?v=20170626083519")' }}
                                    ></div>
                                    <div className="absolute inset-0 bg-white/5"></div>
                                    {[
                                        { id: 'main', name: 'Main Operations Center', top: '45%', left: '35%', status: 'Optimal' },
                                        { id: 'secondary', name: 'Secondary Strategic Hub', top: '35%', left: '15%', status: 'Warning' },
                                        { id: 'regional', name: 'Regional Processing Node', top: '25%', left: '60%', status: 'Optimal' },
                                        { id: 'tertiary', name: 'Tertiary Connectivity Site', top: '65%', left: '75%', status: 'Critical' }
                                    ].map((hub) => (
                                        <div 
                                            key={hub.id}
                                            className="absolute group/pin cursor-pointer transform -translate-x-1/2 -translate-y-1/2"
                                            style={{ top: hub.top, left: hub.left }}
                                            onClick={() => setViewMode('spatial')}
                                        >
                                            <div className="relative">
                                                <div className={`absolute inset-0 w-8 h-8 -m-2 bg-${hub.status === 'Optimal' ? 'emerald' : hub.status === 'Warning' ? 'amber' : 'rose'}-500/20 rounded-full animate-ping`}></div>
                                                <div className={`w-4 h-4 bg-${hub.status === 'Optimal' ? 'emerald' : hub.status === 'Warning' ? 'amber' : 'rose'}-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center`}>
                                                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                                </div>
                                                <div className="absolute left-6 top-1/2 -translate-y-1/2 bg-white px-3 py-1.4 rounded-xl shadow-[0_10px_25px_rgba(0,0,0,0.1)] border border-slate-100 whitespace-nowrap group-hover/pin:scale-105 group-hover/pin:shadow-xl transition-all z-20">
                                                    <p className="text-[10px] font-black text-slate-800">{hub.name}</p>
                                                    <p className={`text-[8px] font-bold text-${hub.status === 'Optimal' ? 'emerald' : hub.status === 'Warning' ? 'amber' : 'rose'}-600`}>
                                                        Site Active • {hub.status}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                /* SPATIAL FLOOR VIEW */
                                <div className="relative w-full h-full animate-in fade-in slide-in-from-bottom-4 duration-700">
                                    <div 
                                        className="absolute inset-0 bg-[#F9F7F2] bg-cover bg-center bg-no-repeat opacity-80"
                                        style={{ backgroundImage: 'url("/assets/factory_blueprint.png")' }}
                                    ></div>
                                    <div className="absolute inset-0">
                                        {[
                                            { id: 'M-101', type: 'CNC', top: '25%', left: '15%', status: 'Optimal', load: 3.2, icon: Settings },
                                            { id: 'M-102', type: 'CNC', top: '45%', left: '15%', status: 'Optimal', load: 1.5, icon: Settings },
                                            { id: 'M-103', type: 'CNC', top: '65%', left: '15%', status: 'Warning', load: 4.8, icon: Settings },
                                            { id: 'M-104', type: 'ARM', top: '25%', left: '35%', status: 'Optimal', load: 0.8, icon: Layers },
                                            { id: 'M-105', type: 'ARM', top: '25%', left: '50%', status: 'Critical', load: 6.2, icon: Layers },
                                            { id: 'M-106', type: 'ARM', top: '45%', left: '35%', status: 'Optimal', load: 0.9, icon: Layers },
                                            { id: 'M-107', type: 'ARM', top: '45%', left: '50%', status: 'Optimal', load: 0.7, icon: Layers },
                                            { id: 'M-108', type: 'SRV', top: '75%', left: '42%', status: 'Warning', load: 2.4, icon: Cpu },
                                            { id: 'M-109', type: 'SRV', top: '88%', left: '42%', status: 'Optimal', load: 1.1, icon: Cpu },
                                            { id: 'M-110', type: 'SRV', top: '75%', left: '58%', status: 'Optimal', load: 1.3, icon: Cpu },
                                            { id: 'M-111', type: 'SRV', top: '88%', left: '58%', status: 'Optimal', load: 1.2, icon: Cpu },
                                            { id: 'M-112', type: 'LAB', top: '30%', left: '75%', status: 'Optimal', load: 0.4, icon: Activity },
                                            { id: 'M-113', type: 'LAB', top: '55%', left: '75%', status: 'Optimal', load: 0.5, icon: Activity },
                                            { id: 'M-114', type: 'PKG', top: '85%', left: '25%', status: 'Optimal', load: 2.1, icon: Zap },
                                            { id: 'M-115', type: 'PKG', top: '85%', left: '10%', status: 'Warning', load: 3.8, icon: Zap },
                                            { id: 'M-116', type: 'CNC', top: '75%', left: '85%', status: 'Optimal', load: 2.5, icon: Settings },
                                            { id: 'M-117', type: 'CNC', top: '90%', left: '85%', status: 'Optimal', load: 2.2, icon: Settings },
                                            { id: 'M-118', type: 'HVAC', top: '35%', left: '88%', status: 'Critical', load: 8.5, icon: Wind }
                                        ].map((m) => {
                                            const MacIcon = m.icon;
                                            const color = m.status === 'Optimal' ? 'emerald' : m.status === 'Warning' ? 'amber' : 'rose';
                                            return (
                                                <div key={m.id} className="absolute transform -translate-x-1/2 -translate-y-1/2 group/machine" style={{ top: m.top, left: m.left }}>
                                                    <div className="relative flex flex-col items-center">
                                                        {/* Tooltip */}
                                                        <div className="absolute bottom-full mb-3 hidden group-hover/machine:flex flex-col bg-white p-3 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-slate-100 w-52 z-50 animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200 pointer-events-none">
                                                            <div className="flex justify-between items-center mb-3">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.id}</span>
                                                                <div className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-${color}-50 text-${color}-600 border border-${color}-100`}>
                                                                    {m.status}
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-3 bg-slate-50/50 p-2 rounded-xl border border-slate-100/50">
                                                                <div className={`p-2.5 rounded-lg bg-white shadow-sm border border-slate-100 text-${color}-500`}>
                                                                    <MacIcon size={18} />
                                                                </div>
                                                                <div className="overflow-hidden">
                                                                    <p className="text-[12px] font-black text-slate-800 truncate leading-tight">{m.type} Processor</p>
                                                                    <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-tighter">Site Node Active</p>
                                                                </div>
                                                            </div>
                                                            <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between items-center">
                                                                <div className="flex flex-col">
                                                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Load Status</span>
                                                                    <span className="text-[10px] font-bold text-slate-500">Live Telemetry</span>
                                                                </div>
                                                                <span className={`text-sm font-black text-${color}-600 tracking-tighter`}>{m.load.toFixed(2)} kW</span>
                                                            </div>
                                                            {/* Tooltip Arrow */}
                                                            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r border-b border-slate-100 rotate-45"></div>
                                                        </div>

                                                        <div className={`absolute bottom-0 w-12 h-4 blur-md opacity-20 bg-${color}-500 transition-all group-hover/machine:opacity-40`}></div>
                                                        <div className={`w-14 h-14 rounded-2xl bg-white border-2 border-slate-200 shadow-sm flex items-center justify-center relative cursor-pointer group-hover/machine:border-${color}-500 group-hover/machine:scale-110 group-hover/machine:-translate-y-1 transition-all duration-300 z-10`}>
                                                            <MacIcon size={24} className="text-slate-600 group-hover/machine:text-slate-900 transition-colors" strokeWidth={2} />
                                                            <div className={`absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full border-4 border-white bg-${color}-500 shadow-sm group-hover/machine:scale-110 transition-transform`}></div>
                                                        </div>
                                                        <div className="mt-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-lg shadow-sm border border-slate-100 group-hover/machine:shadow-md transition-all">
                                                            <span className="text-[9px] font-black text-slate-800">{m.load.toFixed(1)}kW</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100">
                            <div className="flex justify-between items-center text-xs mb-3 px-2">
                                <div className="flex items-center gap-2">
                                    <Zap size={14} className="text-brand" />
                                    <span className="font-black text-slate-700 uppercase tracking-widest">Aggregate Site Load</span>
                                </div>
                                <span className="font-black text-brand text-sm">{aiData.stats ? aiData.stats.utilization_pct : '...'}%</span>
                            </div>
                            <div className="w-full h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                <div className={`h-full transition-all duration-1000 ${
                                    util > 85 ? 'bg-orange-600' : util > 60 ? 'bg-amber-400' : 'bg-emerald-500'
                                }`} style={{ width: `${aiData.stats ? aiData.stats.utilization_pct : 0}%` }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Load Forecast & Analysis Card */}
                    <div className="card bg-white border border-slate-200 shadow-xl p-6">
                        <div className="flex justify-between items-center mb-8">
                            <div>
                                <h3 className="font-bold text-lg">Load Forecast & Analysis</h3>
                                <p className="text-xs text-gridz-muted">Historical Load vs. AI Auto-regressive Forecast Horizon</p>
                            </div>
                            <div className="bg-slate-100 rounded-lg px-3 py-1.5 flex items-center gap-2 cursor-pointer">
                                <span className="text-xs font-semibold">Today</span>
                                <Clock size={14} className="text-gridz-muted" />
                            </div>
                        </div>
                        <div className="h-[250px] w-full">
                            {aiData.loading ? (
                                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                                    <div className="w-8 h-8 border-4 border-slate-200 border-t-brand rounded-full animate-spin mb-4"></div>
                                    <p className="text-sm font-semibold animate-pulse">Running AI Forecast...</p>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={aiData.chart_data}>
                                        <defs>
                                            <linearGradient id="colorCons" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#4ADE80" stopOpacity={0.1} />
                                                <stop offset="95%" stopColor="#4ADE80" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <Area type="monotone" dataKey="consumption" name="Actual Load (kW)" stroke="#4ADE80" fillOpacity={1} fill="url(#colorCons)" strokeWidth={3} connectNulls />
                                        <Area type="monotone" dataKey="forecast" name="AI Forecast (kW)" stroke="#F59E0B" strokeDasharray="5 5" fill="none" strokeWidth={2} connectNulls />
                                        <Area type="monotone" dataKey="injected" name="Renewable (kW)" stroke="#8B5CF6" fill="none" strokeWidth={2} connectNulls />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                        <div className="flex gap-4 mt-4">
                            {[
                                { label: 'Actual Load', color: 'bg-[#4ADE80]' },
                                { label: 'AI Forecast', color: 'bg-[#F59E0B]' },
                                { label: 'Renewables', color: 'bg-violet-500' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${item.color}`}></div>
                                    <span className="text-[10px] font-medium text-gridz-muted uppercase tracking-wider">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column - Monitoring Sidebar */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Live Alerts */}
                    <div className="card bg-white border border-slate-200 shadow-xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg">Real-time Alerts</h3>
                            <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">Live</span>
                        </div>
                        <div className="space-y-4">
                            {aiData.alerts && aiData.alerts.length > 0 ? (
                                aiData.alerts.map((alert, i) => {
                                    const Icon = alert.icon === 'AlertCircle' ? AlertCircle : (alert.icon === 'TrendingUp' ? TrendingUp : Zap);
                                    return (
                                        <div key={i} className="flex gap-3 items-start p-3 rounded-xl border border-slate-50">
                                            <div className={`p-2 rounded-lg ${alert.bg} ${alert.color}`}>
                                                <Icon size={18} />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-xs font-bold leading-tight">{alert.title}</p>
                                                <p className="text-[10px] text-slate-500 mt-1">{alert.desc}</p>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-center text-xs text-slate-400 py-4">No critical alerts detected.</div>
                            )}
                        </div>
                    </div>

                    {/* CO2 Gauge */}
                    <div className="card bg-white border border-slate-200 shadow-xl overflow-hidden group">
                        <div className="flex justify-between items-center mb-6 px-2">
                            <div>
                                <h3 className="font-bold text-lg text-slate-800 tracking-tight">CO2 emission</h3>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Environmental Impact</p>
                            </div>
                            <span className={`text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg ${badgeClass}`}>
                                {badgeLabel}
                            </span>
                        </div>
                        <div className="relative flex justify-center py-6">
                            <div className="relative w-44 h-44 rounded-full border-[10px] border-slate-50 flex items-center justify-center overflow-hidden shadow-inner bg-slate-50 group-hover:border-slate-100 transition-all duration-500">
                                {/* Wave Background SVG */}
                                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                                    <defs>
                                        <linearGradient id="waveGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                            <stop offset="0%" stopColor={util > 85 ? '#F97316' : util > 60 ? '#F59E0B' : '#10B981'} stopOpacity="0.6" />
                                            <stop offset="100%" stopColor={util > 85 ? '#EA580C' : util > 60 ? '#B45309' : '#047857'} stopOpacity="0.9" />
                                        </linearGradient>
                                    </defs>
                                    <path 
                                        d="M-20 100 V 20 Q 15 10 50 20 T 120 20 V 100 Z" 
                                        fill="url(#waveGradient)"
                                        className="transition-all duration-1000 ease-in-out"
                                        style={{ transform: `translateY(${100 - util}%)` }}
                                    />
                                </svg>
                                <div className="relative z-10 text-center">
                                    <p className="text-5xl font-black text-slate-800 tracking-tighter drop-shadow-sm">
                                        {util}%
                                    </p>
                                    <p className="text-[11px] font-black text-slate-800/60 uppercase tracking-[0.3em] mt-1">Usage</p>
                                </div>
                            </div>
                        </div>
                        <div className="text-center pb-4 pt-2">
                            <p className="text-2xl font-black text-slate-800 tracking-tight">{aiData.stats ? aiData.stats.co2_emission_kt : '...'} KT</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Daily CO2 output</p>
                        </div>
                    </div>

                    {/* Network Power Quality */}
                    <div className="card bg-white border border-slate-200 shadow-xl space-y-5 group/net">
                        <div className="flex justify-between items-center px-1">
                            <h3 className="font-bold text-lg text-slate-800">Network Quality</h3>
                            <Activity size={18} className="text-brand opacity-50 group-hover/net:opacity-100 transition-opacity" />
                        </div>
                        {networkQuality ? (
                            <div className="space-y-5">
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="text-3xl font-black text-slate-800 tracking-tighter">{networkQuality.score.toFixed(2)}</span>
                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Stability Index</span>
                                    </div>
                                    <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter shadow-sm ${
                                        networkQuality.status === 'Alert' ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                    }`}>
                                        {networkQuality.status}
                                    </div>
                                </div>
                                
                                <div className="relative w-full h-2.5 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                    <div 
                                        className={`h-full transition-all duration-1000 shadow-sm ${networkQuality.status === 'Alert' ? 'bg-orange-500' : 'bg-emerald-500'}`} 
                                        style={{ width: `${networkQuality.score * 100}%` }}
                                    ></div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 pt-2">
                                    <div className="p-2 rounded-xl border border-slate-50 bg-slate-50/50">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Detected Type</p>
                                        <p className="text-[11px] font-bold text-slate-700">{networkQuality.type}</p>
                                    </div>
                                    <div className="p-2 rounded-xl border border-slate-50 bg-slate-50/50">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Threshold</p>
                                        <p className="text-[11px] font-bold text-slate-700">{networkQuality.threshold.toFixed(2)} THD</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600 px-1 bg-emerald-50/50 py-1.5 rounded-lg border border-emerald-50">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                    <span>Signal processing: Phase locked & stable</span>
                                </div>
                            </div>
                        ) : (
                            <div className="h-40 flex items-center justify-center">
                                <Activity className="animate-pulse text-slate-200" size={32} />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer / Renewable Energy Score */}
            <div className="card bg-white border-2 border-slate-50 relative overflow-hidden group">
                {/* Background Accent */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-center relative z-10">
                    <div className="space-y-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <Sun className="text-amber-500 fill-amber-500/20" size={18} />
                                <h3 className="font-bold text-lg">Renewable Energy Performance</h3>
                            </div>
                            <p className="text-xs text-gridz-muted">Powered by Huawei FusionSolar™ Smart String Inverters & ESS</p>
                        </div>
                        <div className="flex items-end gap-2">
                            <span className="text-xs text-gridz-muted uppercase font-bold tracking-wider">Total Output</span>
                            <p className="text-2xl font-black text-brand">
                                {aiData.stats ? aiData.stats.total_energy_kwh.toLocaleString() : '...'} kWh
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-y-6 gap-x-4 border-l border-slate-100 pl-8">
                        {[
                            { label: '5.2 MW', sub: 'Installed Capacity' },
                            { label: `${(aiData.stats && aiData.stats.renewable_share) ? aiData.stats.renewable_share : 68}%`, sub: 'Renewable Share' },
                            { label: `${(aiData.stats && aiData.stats.co2_reduction) ? aiData.stats.co2_reduction : 12.5} KT`, sub: 'CO2 Saved Today' },
                            { label: '1.2%', sub: 'Energy Loss' },
                            { label: '99.5%', sub: 'Inverter Efficiency' },
                            { label: 'Huawei', sub: 'Hardware Tier' },
                        ].map((stat, i) => (
                            <div key={i} className="group/stat hover:translate-x-1 transition-transform cursor-default">
                                <p className="text-sm font-black text-gridz-text group-hover/stat:text-brand transition-colors">{stat.label}</p>
                                <p className="text-[10px] text-gridz-muted font-medium uppercase tracking-tighter">{stat.sub}</p>
                            </div>
                        ))}
                    </div>

                    <div className="relative h-44 overflow-hidden rounded-2xl bg-gradient-to-b from-sky-50 to-slate-200 border border-slate-200 flex flex-col justify-end items-center group/roof">
                        
                        {/* Factory Roof Surface (Perspective) */}
                        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-b from-slate-200/80 to-slate-300 border-t border-slate-300" 
                             style={{ transformOrigin: 'bottom', transform: 'perspective(600px) rotateX(60deg)' }}>
                            {/* Seamless Metal Roof Lines */}
                            <div className="absolute inset-0 opacity-40" 
                                 style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 38px, rgba(0,0,0,0.10) 39px, rgba(0,0,0,0.15) 40px)' }}></div>
                        </div>

                        {/* Sun in the Sky */}
                        <div className="absolute top-4 left-6 text-amber-400/80 drop-shadow-[0_0_15px_rgba(251,191,36,0.8)]">
                            <Sun size={28} className="animate-spin-slow" />
                        </div>

                        {/* Solar Array on A-Frames */}
                        <div className="relative z-10 flex gap-6 mb-8 perspective-1000">
                            {[0, 1, 2].map((i) => (
                                <div key={i} className="relative w-20 h-28 transform transition-transform duration-500 hover:-translate-y-2">
                                    {/* Back Shadow */}
                                    <div className="absolute -bottom-3 left-1 right-1 h-3 bg-black/20 blur-[4px]"></div>

                                    {/* Support Brackets (A-frames) - Back Leg */}
                                    <div className="absolute -bottom-2 left-3 w-1 h-8 bg-slate-400 border-r border-slate-500 shadow-sm" style={{ transformOrigin: 'bottom', transform: 'skewX(20deg)' }}></div>
                                    <div className="absolute -bottom-2 right-3 w-1 h-8 bg-slate-400 border-r border-slate-500 shadow-sm" style={{ transformOrigin: 'bottom', transform: 'skewX(20deg)' }}></div>
                                    
                                    {/* Front Leg */}
                                    <div className="absolute -bottom-1 left-2 w-1 h-4 bg-slate-300 border-r border-slate-400 shadow-sm" style={{ transformOrigin: 'bottom', transform: 'skewX(-10deg)' }}></div>
                                    <div className="absolute -bottom-1 right-2 w-1 h-4 bg-slate-300 border-r border-slate-400 shadow-sm" style={{ transformOrigin: 'bottom', transform: 'skewX(-10deg)' }}></div>

                                    {/* Main Panel Frame */}
                                    <div className="absolute inset-0 bg-slate-800 rounded-[2px] border-[2px] border-slate-300 shadow-[0_8px_16px_rgba(0,0,0,0.4)] overflow-hidden" 
                                         style={{ transformOrigin: 'top', transform: 'rotateX(35deg)' }}>
                                        {/* Solar Cell Grid */}
                                        <div className="absolute inset-0 grid grid-cols-4 grid-rows-6 gap-[1px] p-[1px] bg-slate-950">
                                            {Array.from({ length: 24 }).map((_, idx) => (
                                                <div key={idx} className="bg-gradient-to-br from-[#0f172a] to-[#1e3a8a] relative overflow-hidden">
                                                    {/* Cell Busbars (Silver lines) */}
                                                    <div className="absolute inset-0 flex justify-evenly opacity-30">
                                                        <div className="w-[1px] h-full bg-slate-300"></div>
                                                        <div className="w-[1px] h-full bg-slate-300"></div>
                                                        <div className="w-[1px] h-full bg-slate-300"></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        {/* Ambient Sky Reflection */}
                                        <div className="absolute inset-0 bg-gradient-to-b from-sky-200/20 to-transparent"></div>
                                        {/* Animated Glare Sweep */}
                                        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/30 to-transparent -translate-x-full animate-shimmer" style={{ animationDelay: `${i * 200}ms` }}></div>
                                        
                                        {/* Huawei Branding Micro-detail */}
                                        <div className="absolute bottom-1 right-2 opacity-60 select-none">
                                            <span className="text-white font-black tracking-tighter text-[6px]">HUAWEI</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
