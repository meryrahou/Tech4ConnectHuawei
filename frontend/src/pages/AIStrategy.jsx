import React from 'react';
import {
    Zap,
    TrendingDown,
    Clock,
    Settings,
    AlertTriangle,
    ShieldCheck,
    ArrowRight,
    TrendingUp,
    Activity
} from 'lucide-react';
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
    BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { getForecastKpis } from '../utils/api';

const radarData = [
    { subject: 'Energy used', A: 120, B: 110, fullMark: 150 },
    { subject: 'Peaks', A: 98, B: 130, fullMark: 150 },
    { subject: 'Power', A: 86, B: 130, fullMark: 150 },
    { subject: 'Time', A: 99, B: 100, fullMark: 150 },
];

const barData = [
    { name: 'oven A', before: 75, after: 35 },
    { name: 'Engine D', before: 24, after: 60 },
    { name: 'Fan E', before: 61, after: 45 },
    { name: 'Compressor', before: 48, after: 65 },
];

const Optimization = () => {
    const [forecastStats, setForecastStats] = React.useState(null);

    React.useEffect(() => {
        const fetchForecast = async () => {
            try {
                const response = await getForecastKpis();
                if (response.data && response.data.stats) {
                    setForecastStats(response.data.stats);
                }
            } catch (err) {
                console.error("AI Strategy forecast fetch error", err);
            }
        };
        fetchForecast();
        const intervalId = setInterval(fetchForecast, 30000);
        return () => clearInterval(intervalId);
    }, []);

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">AI Optimization & Insights</h1>
                <p className="text-gridz-muted mt-1">Machine learning insights and forecasting</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Number of Peaks (24h)', value: forecastStats ? forecastStats.n_alerts_peak_24h : '...', change: '', type: 'negative', color: 'text-rose-500' },
                    { label: 'Energy Load (kW)', value: forecastStats ? forecastStats.current_load : '...', change: '', type: 'positive', color: 'text-brand' },
                    { label: 'Max Peak (24h)', value: forecastStats ? `${forecastStats.peak_24h} kW` : '...', change: '', type: 'positive', color: 'text-brand' },
                    { label: 'System Volatility', value: forecastStats ? `${forecastStats.volatility_24h}` : '...', change: '', type: 'negative', color: 'text-rose-500' },
                ].map((kpi, i) => (
                    <div key={i} className="card p-5">
                        <p className="text-xs text-gridz-muted mb-1 font-medium">{kpi.label}</p>
                        <div className="flex items-baseline gap-4 mt-2">
                            {kpi.change && (
                                <div className={`flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100 ${kpi.color}`}>
                                    {kpi.type === 'positive' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                                    <span className="text-[10px] font-bold">{kpi.change}</span>
                                </div>
                            )}
                            <span className="text-[10px] text-gridz-muted">vs last hour</span>
                        </div>
                        <p className="text-4xl font-black mt-2">{kpi.value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Operational Efficiency Card */}
                <div className="card h-[420px] flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-lg">Operational Efficiency</h3>
                    </div>
                    <div className="flex-1 flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                                <PolarGrid stroke="#e2e8f0" />
                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748B', fontWeight: 600 }} />
                                <Radar name="Before" dataKey="A" stroke="#CBD5E1" fill="#CBD5E1" fillOpacity={0.2} strokeWidth={2} />
                                <Radar name="After" dataKey="B" stroke="#4ADE80" fill="#4ADE80" fillOpacity={0.5} strokeWidth={3} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-slate-50">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-slate-300"></div>
                            <span className="text-[10px] font-bold text-gridz-muted">Before optimization</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-brand"></div>
                            <span className="text-[10px] font-bold text-brand">After optimization</span>
                        </div>
                    </div>
                </div>

                {/* Consumption Comparison Card */}
                <div className="card h-[420px] flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-lg">Consumption Index</h3>
                    </div>
                    <div className="flex-1 flex items-end gap-6 px-4 pb-4">
                        {barData.map((item, i) => (
                            <div key={i} className="flex-1 flex flex-col items-center gap-3 h-full justify-end">
                                <div className="relative w-full flex-1 flex flex-col justify-end bg-slate-50 rounded-lg overflow-hidden border border-slate-100 p-1">
                                    <div
                                        className="w-full bg-rose-400/40 rounded-sm mb-1"
                                        style={{ height: `${item.before}%` }}
                                    ></div>
                                    <div
                                        className="w-full bg-brand rounded-sm"
                                        style={{ height: `${item.after}%` }}
                                    >
                                        <div className="absolute top-2 left-0 right-0 text-center">
                                            <span className="text-[9px] font-black">{item.before}%</span>
                                        </div>
                                    </div>
                                </div>
                                <span className="text-[9px] font-black text-gridz-muted whitespace-nowrap uppercase tracking-tight">{item.name}</span>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-slate-50">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-rose-400/40"></div>
                            <span className="text-[10px] font-bold text-gridz-muted">Before optimization</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-brand"></div>
                            <span className="text-[10px] font-bold text-brand">After optimization</span>
                        </div>
                    </div>
                </div>

                {/* Real-time Actions Card (Replaced Alerts Table) */}
                <div className="card h-[420px] flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-lg">Real-time actions</h3>
                        <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">Live</span>
                    </div>
                    <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                        {[
                            { title: 'High consumption detected in Sector 3', time: '2 min ago', type: 'alert' },
                            { title: 'Transformer T-042 offline', time: '2 min ago', type: 'alert' },
                            { title: 'Solar production exceeding forecast by 15%', time: '2 min ago', type: 'resolved', user: 'Admin' },
                        ].map((action, i) => (
                            <div key={i} className="p-3 rounded-xl border border-gridz-border space-y-2 hover:border-brand/40 transition-colors group bg-white shadow-sm">
                                <p className="text-[11px] font-bold leading-tight group-hover:text-brand transition-colors flex items-start gap-2">
                                    <AlertTriangle size={14} className="shrink-0 text-rose-500 mt-0.5" />
                                    {action.title}
                                </p>
                                <div className="flex items-center justify-between">
                                    <span className="text-[9px] text-gridz-muted font-medium italic">{action.time} {action.user && `• resolved by ${action.user}`}</span>
                                    <div className="flex gap-1.5">
                                        {action.type === 'alert' ? (
                                            <>
                                                <button className="text-[9px] font-bold text-gridz-muted hover:text-rose-500">Decline</button>
                                                <button className="px-2 py-0.5 rounded bg-brand/10 text-brand text-[9px] font-bold hover:bg-brand hover:text-white transition-all border border-brand/10">Apply AI</button>
                                            </>
                                        ) : (
                                            <ShieldCheck size={14} className="text-brand opacity-60" />
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Gridz Insights - Full Page Width */}
            <div className="card bg-brand-deep text-white relative overflow-hidden group shadow-premium hover:shadow-2xl transition-all duration-500">
                <div className="absolute top-[-20%] right-[-10%] opacity-10 rotate-[20deg] group-hover:rotate-[30deg] transition-all duration-1000">
                    <Zap size={240} fill="white" />
                </div>
                <div className="relative z-10 flex flex-col md:flex-row items-center gap-10 p-6">
                    <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-2xl self-start md:self-center shrink-0">
                        <Zap size={48} fill="white" className="drop-shadow-lg" />
                    </div>
                    <div className="space-y-6 flex-1">
                        <h2 className="text-4xl font-black italic tracking-tighter flex items-center gap-4">
                            Gridz <span className="font-light not-italic">Insights</span>
                        </h2>
                        <p className="text-lg text-brand-light leading-relaxed max-w-4xl">
                            System demand is <span className="font-bold text-white underline decoration-amber-400 decoration-2 underline-offset-4">4520 MW</span> with a strong <span className="font-bold text-white">45% renewable penetration</span> and <span className="font-bold text-white">85% battery storage</span>.
                            <span className="font-extrabold text-amber-300 ml-2">Critical alert:</span> Two voltage anomalies in Sector 4 demand <span className="underline font-bold text-white decoration-rose-400 underline-offset-4">immediate investigation</span> to mitigate localized <span className="italic font-bold">instability</span> and equipment risk.
                            Grid frequency at <span className="font-mono text-2xl font-black text-white ml-2 bg-white/10 px-3 py-1 rounded-lg">50.02Hz</span>.
                        </p>
                        <button className="flex items-center gap-3 text-white font-bold text-xl hover:translate-x-3 transition-all group">
                            Explore full report <div className="h-0.5 w-16 bg-white transition-all group-hover:w-24"></div> <ArrowRight size={28} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Optimization;
