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
    Activity
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { getForecastKpis, getNetworkQuality } from '../utils/api';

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
    // Derived gauge state — single source of truth for CO2 card
    const util = aiData.stats ? aiData.stats.utilization_pct : 0;
    const badgeClass = util > 85 ? 'bg-rose-500 shadow-rose-200' : util > 60 ? 'bg-amber-500 shadow-amber-200' : 'bg-emerald-500 shadow-emerald-200';
    const badgeLabel = util > 85 ? 'Danger' : util > 60 ? 'Warning' : 'Safe';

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
                {/* Left Column - Map & Analysis */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Factory Micro-grid Card */}
                        <div className="card h-full min-h-[400px] flex flex-col relative overflow-hidden group">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h3 className="font-bold text-lg">Factory Micro-grid</h3>
                                    <p className="text-[10px] text-gridz-muted">Real-time machine performance</p>
                                </div>
                                <div className="flex gap-1">
                                    <div className="w-2 h-2 rounded-full bg-brand"></div>
                                    <div className="w-2 h-2 rounded-full bg-amber-400"></div>
                                    <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                                </div>
                            </div>

                            <div className="flex-1 grid grid-cols-6 gap-3 content-start">
                                {[
                                    { id: 'M-101', type: 'Compressor', status: 'Optimal', load: 72, color: 'brand' },
                                    { id: 'M-102', type: 'HVAC', status: 'Optimal', load: 45, color: 'brand' },
                                    { id: 'M-103', type: 'Pump A', status: 'Warning', load: 88, color: 'amber-400' },
                                    { id: 'M-104', type: 'Conveyor', status: 'Optimal', load: 30, color: 'brand' },
                                    { id: 'M-105', type: 'Robot Arm', status: 'Critical', load: 95, color: 'rose-500' },
                                    { id: 'M-106', type: 'Boiler', status: 'Optimal', load: 55, color: 'brand' },
                                    { id: 'M-107', type: 'CNC #1', status: 'Optimal', load: 68, color: 'brand' },
                                    { id: 'M-108', type: 'CNC #2', status: 'Warning', load: 82, color: 'amber-400' },
                                    { id: 'M-109', type: 'Assembly', status: 'Optimal', load: 40, color: 'brand' },
                                    { id: 'M-110', type: 'Chiller', status: 'Optimal', load: 50, color: 'brand' },
                                    { id: 'M-111', type: 'Compressor 2', status: 'Optimal', load: 65, color: 'brand' },
                                    { id: 'M-112', type: 'Lighting', status: 'Optimal', load: 20, color: 'brand' },
                                    { id: 'M-113', type: 'Ventilation', status: 'Optimal', load: 35, color: 'brand' },
                                    { id: 'M-114', type: 'Pump B', status: 'Optimal', load: 48, color: 'brand' },
                                    { id: 'M-115', type: 'Molding #1', status: 'Warning', load: 79, color: 'amber-400' },
                                    { id: 'M-116', type: 'Molding #2', status: 'Optimal', load: 60, color: 'brand' },
                                    { id: 'M-117', type: 'Extruder', status: 'Optimal', load: 52, color: 'brand' },
                                    { id: 'M-118', type: 'Oven', status: 'Critical', load: 98, color: 'rose-500' },
                                ].map((m, i) => (
                                    <div
                                        key={m.id}
                                        className="relative group/machine"
                                    >
                                        <div
                                            className={`h-12 rounded-lg border-2 border-transparent hover:border-white/50 transition-all cursor-pointer flex items-center justify-center text-[10px] font-bold text-white shadow-sm ${m.color === 'brand' ? 'bg-brand' :
                                                    m.color === 'amber-400' ? 'bg-amber-400' : 'bg-rose-500'
                                                }`}
                                        >
                                            {m.id}
                                        </div>

                                        {/* Tooltip on Hover */}
                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 p-2 bg-slate-900 text-white rounded-lg opacity-0 invisible group-hover/machine:opacity-100 group-hover/machine:visible transition-all z-50 shadow-xl pointer-events-none">
                                            <p className="text-[10px] font-bold border-b border-white/20 pb-1 mb-1">{m.type}</p>
                                            <div className="space-y-0.5">
                                                <div className="flex justify-between">
                                                    <span className="text-[8px] text-slate-400">Code</span>
                                                    <span className="text-[8px] font-mono">{m.id}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-[8px] text-slate-400">Status</span>
                                                    <span className={`text-[8px] font-bold ${m.color === 'brand' ? 'text-brand' : m.color === 'amber-400' ? 'text-amber-400' : 'text-rose-400'}`}>{m.status}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-[8px] text-slate-400">Load</span>
                                                    <span className="text-[8px] font-bold">{m.load}%</span>
                                                </div>
                                            </div>
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-900"></div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 pt-4 border-t border-gridz-border">
                                <div className="flex justify-between text-xs mb-2">
                                    <span className="font-semibold text-gridz-text">Total Factory Load</span>
                                    <span className="font-bold text-brand">{aiData.stats ? aiData.stats.utilization_pct : '...'}%</span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-brand transition-all duration-1000" style={{ width: `${aiData.stats ? aiData.stats.utilization_pct : 0}%` }}></div>
                                </div>
                                <div className="flex justify-between mt-2 text-[10px] text-gridz-muted">
                                    <span>{aiData.stats ? aiData.stats.current_load : '...'} kW Current</span>
                                    <span>12.0 kW Capacity</span>
                                </div>
                            </div>
                        </div>

                        {/* Network Power Quality Card */}
                        <div className="card space-y-4 flex flex-col justify-between">
                            <div>
                                <h3 className="font-bold text-lg">Network Power Quality</h3>
                                <p className="text-[10px] text-gridz-muted">Live Autoencoder Anomaly Detection</p>
                            </div>
                            
                            {networkQuality ? (
                                <div className="flex-1 flex flex-col pt-2">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="text-3xl font-bold flex items-baseline gap-1">
                                            {networkQuality.score.toFixed(2)}
                                            <span className="text-sm font-normal text-gridz-muted">/ 1.0</span>
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${
                                            networkQuality.status === 'Alert' ? 'bg-rose-50 text-rose-600 border-rose-200' : 
                                            networkQuality.status === 'Warning' ? 'bg-amber-50 text-amber-600 border-amber-200' : 
                                            'bg-emerald-50 text-emerald-600 border-emerald-200'
                                        }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full ${
                                                networkQuality.status === 'Alert' ? 'bg-rose-500' : 
                                                networkQuality.status === 'Warning' ? 'bg-amber-500' : 'bg-emerald-500' 
                                            }`}></div>
                                            {networkQuality.status}
                                        </div>
                                    </div>
                                    
                                    {/* Score Gauge */}
                                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-6 relative">
                                        <div 
                                            className={`h-full transition-all duration-1000 ${
                                                networkQuality.status === 'Alert' ? 'bg-rose-500' : 
                                                networkQuality.status === 'Warning' ? 'bg-amber-400' : 'bg-emerald-500'
                                            }`} 
                                            style={{ width: `${Math.min(100, networkQuality.score * 100)}%` }}
                                        ></div>
                                        <div className="absolute top-0 bottom-0 border-l border-slate-300 z-10" style={{ left: '33%' }}></div>
                                        <div className="absolute top-0 bottom-0 border-l border-slate-300 z-10" style={{ left: '67%' }}></div>
                                    </div>

                                    <div className="space-y-3 mt-auto">
                                        <div className="flex justify-between items-center text-sm p-2 rounded-lg bg-slate-50 border border-slate-100">
                                            <span className="text-gridz-muted">Detected Type</span>
                                            <span className="font-mono font-semibold text-xs text-slate-700">{networkQuality.type}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm p-2 rounded-lg bg-slate-50 border border-slate-100">
                                            <span className="text-gridz-muted">Ref. Threshold</span>
                                            <span className="font-mono text-xs">{networkQuality.threshold.toFixed(4)} P95</span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex-1 flex items-center justify-center h-32 text-slate-400">
                                    <Activity className="animate-pulse" />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Measurement Analysis Chart */}
                    <div className="card">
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
                                    <p className="text-sm font-semibold animate-pulse">Running AI Auto-regressive Forecast...</p>
                                    <p className="text-xs mt-2 text-slate-300">Processing sliding windows on CPU</p>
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
                                        <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <Area type="monotone" dataKey="consumption" name="Actual Load (kW)" stroke="#4ADE80" fillOpacity={1} fill="url(#colorCons)" strokeWidth={3} connectNulls />
                                        <Area type="monotone" dataKey="forecast" name="AI Forecast (kW)" stroke="#F59E0B" strokeDasharray="5 5" fill="none" strokeWidth={2} connectNulls />
                                        <Area type="monotone" dataKey="injected" name="Renewable (kW)" stroke="#8B5CF6" fill="none" strokeWidth={2} connectNulls />
                                        <Area type="monotone" dataKey="grid" name="Grid Draw (kW)" stroke="#64748B" strokeDasharray="5 5" fill="none" strokeWidth={2} connectNulls />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                        <div className="flex gap-6 mt-4">
                            {[
                                { label: 'Actual Load', color: 'bg-[#4ADE80]' },
                                { label: 'AI Forecast', color: 'bg-[#F59E0B]' },
                                { label: 'Renewables', color: 'bg-violet-500' },
                                { label: 'Grid Draw', color: 'bg-slate-500' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
                                    <span className="text-[10px] font-medium text-gridz-muted uppercase tracking-wider">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column - Alerts & KPIs */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Live Alerts Card */}
                    <div className="card">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg">Real-time Alerts</h3>
                            <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">Live</span>
                        </div>
                        <div className="space-y-4">
                            {aiData.loading ? (
                                <div className="text-center text-xs text-slate-400 py-4 animate-pulse">Analyzing grid metrics...</div>
                            ) : aiData.alerts && aiData.alerts.length > 0 ? (
                                aiData.alerts.map((alert, i) => {
                                    const Icon = alert.icon === 'AlertCircle' ? AlertCircle : (alert.icon === 'TrendingUp' ? TrendingUp : Zap);
                                    return (
                                        <div key={i} className="flex gap-3 items-start p-3 rounded-xl border border-gridz-border">
                                            <div className={`p-2 rounded-lg ${alert.bg} ${alert.color}`}>
                                                <Icon size={18} />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-xs font-bold leading-tight">{alert.title}</p>
                                                <p className="text-[10px] text-slate-500 mt-1">{alert.desc}</p>
                                                <p className="text-[9px] font-medium text-brand mt-1 uppercase tracking-wider">{alert.target}</p>
                                            </div>
                                            <button className="text-[10px] font-bold text-gridz-text hover:underline">See more &gt;</button>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-center text-xs text-slate-400 py-4">No critical alerts detected by AI.</div>
                            )}
                        </div>
                    </div>

                    {/* CO2 Emission Gauge - High Fidelity */}
                    <div className="card overflow-hidden group border-none bg-white shadow-xl hover:shadow-2xl transition-all duration-500">
                        <div className="flex justify-between items-center mb-6 px-2">
                            <h3 className="font-bold text-lg text-slate-800">CO2 emission</h3>
                            <span className={`text-white text-[11px] font-black px-4 py-1 rounded-full shadow-lg animate-pulse ${badgeClass}`}>
                                {badgeLabel}
                            </span>
                        </div>
                        
                        <div className="relative flex justify-center items-center py-6">
                            {/* Premium SVG Gauge */}
                            <div className="relative w-56 h-56 flex items-center justify-center">
                                {/* Outer Glow/Ring */}
                                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-slate-100 to-white shadow-inner"></div>
                                
                                {/* The Gauge Container */}
                                <div className="relative w-48 h-48 rounded-full border-[10px] border-slate-50 flex items-center justify-center overflow-hidden shadow-2xl bg-slate-100">
                                    
                                    {/* === LIQUID FILL (DYNAMIC) === */}
                                    <div 
                                        className="absolute bottom-0 left-0 right-0 transition-all duration-1000"
                                        style={{ height: `${util}%`, background: 'linear-gradient(to top, #fbbf24, #f97316, #ef4444)' }}
                                    />
                                    {/* === WAVE LAYER 1 === */}
                                    <svg className="absolute animate-wave" style={{ bottom: `calc(${util}% - 16px)`, width: '200%', height: '24px', left: 0 }} viewBox="0 0 400 24" preserveAspectRatio="none">
                                        <path d="M0 12 C 40 0, 80 24, 120 12 S 200 0, 240 12 S 320 24, 360 12 S 400 0, 400 12 L400 24 L0 24 Z" fill="#f97316" />
                                    </svg>
                                    {/* === WAVE LAYER 2 === */}
                                    <svg className="absolute animate-wave-slow" style={{ bottom: `calc(${util}% - 10px)`, width: '200%', height: '18px', left: '-30%' }} viewBox="0 0 400 24" preserveAspectRatio="none">
                                        <path d="M0 14 C 50 2, 100 22, 150 12 S 250 2, 300 14 S 380 22, 400 14 L400 24 L0 24 Z" fill="#fb923c" fillOpacity="0.7" />
                                    </svg>
                                    {/* Inner Text */}
                                    <div className="relative z-10 text-center drop-shadow-md">
                                        <p className="text-5xl font-black text-white tracking-tighter">
                                            {util || '--'}<span className="text-2xl opacity-80">%</span>
                                        </p>
                                    </div>
                                    <div className="absolute inset-0 rounded-full shadow-[inset_0_4px_12px_rgba(0,0,0,0.15)] pointer-events-none"></div>
                                </div>
                                
                                {/* Decorative Outer Border */}
                                <div className="absolute inset-[-4px] rounded-full border-2 border-slate-100/50"></div>
                            </div>
                        </div>
                        
                        <div className="text-center pb-4">
                            <p className="text-2xl font-black text-slate-800 tracking-tight">{aiData.stats ? aiData.stats.co2_emission_kt : '...'} KT</p>
                            <p className="text-[10px] font-bold text-gridz-muted uppercase tracking-widest mt-1">Current daily output</p>
                        </div>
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
                            { label: `${aiData.stats ? aiData.stats.renewable_share : 68}%`, sub: 'Renewable Share' },
                            { label: `${aiData.stats ? aiData.stats.co2_reduction : 12.5} KT`, sub: 'CO2 Saved Today' },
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
