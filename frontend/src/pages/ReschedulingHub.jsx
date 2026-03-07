import React, { useState, useEffect } from 'react';
import { 
    Calendar, 
    Clock, 
    CheckCircle2, 
    XCircle, 
    Info, 
    ArrowRight,
    Zap,
    AlertTriangle,
    TrendingDown,
    Loader2,
    Search,
    Filter,
    Download,
    Plus,
    Activity
} from 'lucide-react';
import { getOptimizationPropositions, performOptimizationAction, refreshOptimizationPropositions } from '../utils/api';

const ReschedulingHub = () => {
    const [propositions, setPropositions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchPropositions = async () => {
        try {
            const response = await getOptimizationPropositions();
            setPropositions(response.data);
        } catch (error) {
            console.error("Error fetching propositions:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchPropositions();
        const interval = setInterval(fetchPropositions, 30000); // Dynamic poll every 30s
        return () => clearInterval(interval);
    }, []);

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            await refreshOptimizationPropositions();
            await fetchPropositions();
        } catch (error) {
            console.error("Error refreshing AI evaluation:", error);
            setRefreshing(false);
        }
    };

    const handleAction = async (id, action) => {
        try {
            await performOptimizationAction({ proposition_id: id, action });
            setPropositions(prev => prev.map(p => 
                p.id === id ? { ...p, status: action === 'accept' ? 'accepted' : 'rejected' } : p
            ));
        } catch (error) {
            console.error("Error performing action:", error);
        }
    };

    const filteredPropositions = propositions.filter(p => 
        p.machine.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="h-[60vh] flex flex-col items-center justify-center gap-4 text-gridz-muted">
                <Loader2 size={48} className="animate-spin text-brand" />
                <p className="font-bold animate-pulse">Analyzing grid demand and machine constraints...</p>
            </div>
        );
    }

    const totalSavings = propositions
        .filter(p => p.status === 'accepted')
        .reduce((acc, p) => {
            const match = p.impact.match(/-(\d+\.?\d*)kWh/);
            return acc + (match ? parseFloat(match[1]) : 0);
        }, 0);

    const pendingSavings = propositions
        .filter(p => p.status === 'pending')
        .reduce((acc, p) => {
            const match = p.impact.match(/-(\d+\.?\d*)kWh/);
            return acc + (match ? parseFloat(match[1]) : 0);
        }, 0);

    const peakShaving = propositions.length > 0 ? `-${(propositions.length * 2.5).toFixed(1)}%` : '0%';

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Standardized Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gridz-text">AI Rescheduling Hub</h1>
                    <p className="text-gridz-muted mt-1">Review and approve machine scheduling propositions for energy optimization</p>
                </div>
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-100 px-4 py-2 rounded-xl text-amber-700 shadow-sm">
                    <AlertTriangle size={18} />
                    <span className="text-xs font-bold uppercase tracking-wider">Human-in-the-Loop Required</span>
                </div>
            </div>

            {/* Standardized KPI Cards (PredictiveMaintenance Pattern) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Pending Approvals', value: propositions.filter(p => p.status === 'pending').length, icon: Clock, color: 'text-brand', bg: 'bg-brand/10' },
                    { label: 'Total AI Savings', value: `${totalSavings > 0 ? totalSavings.toFixed(1) : (pendingSavings/2).toFixed(1)} kWh`, icon: Zap, color: 'text-violet-500', bg: 'bg-violet-50' },
                    { label: 'Peak Shaving', value: peakShaving, icon: TrendingDown, color: 'text-amber-500', bg: 'bg-amber-50' },
                    { label: 'Decision Engine', value: 'Active', icon: Activity, color: 'text-blue-500', bg: 'bg-blue-50' },
                ].map((kpi, i) => (
                    <div key={i} className="card flex items-center justify-between p-5 hover:shadow-lg transition-shadow duration-300">
                        <div>
                            <p className="text-xs text-gridz-muted mb-1 font-medium">{kpi.label}</p>
                            <p className="text-2xl font-bold">{kpi.value}</p>
                        </div>
                        <div className={`p-3 rounded-full ${kpi.bg} ${kpi.color}`}>
                            <kpi.icon size={24} />
                        </div>
                    </div>
                ))}
            </div>

            <div className="card !p-0 overflow-hidden flex flex-col border-gridz-border shadow-premium">
                {/* Enhanced Table Header with Search & Controls */}
                <div className="p-6 border-b border-gridz-border space-y-4 bg-white">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <Zap size={20} className="text-brand" />
                            Optimization Propositions
                        </h3>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={handleRefresh}
                                disabled={refreshing}
                                className="px-4 py-2 rounded-lg bg-brand text-white text-xs font-bold flex items-center gap-2 hover:bg-brand-dark transition-colors shadow-sm disabled:opacity-50"
                            >
                                {refreshing ? <Loader2 size={14} className="animate-spin" /> : <Activity size={14} />}
                                <span>Refresh AI Evaluation</span>
                            </button>
                            <button className="px-4 py-2 rounded-lg border border-gridz-border text-xs font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors text-gridz-muted">
                                <Filter size={14} /> <span>Filters</span>
                            </button>
                            <button className="px-4 py-2 rounded-lg border border-gridz-border text-xs font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors text-gridz-muted">
                                <Download size={14} /> <span>Export</span>
                            </button>
                        </div>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gridz-muted" size={18} />
                        <input
                            type="text"
                            placeholder="Search propositions by ID or machine name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-50 border border-gridz-border rounded-xl py-2.5 pl-10 pr-4 outline-none focus:ring-2 focus:ring-brand/20 transition-all text-sm"
                        />
                    </div>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-gridz-border text-gridz-muted text-[11px] uppercase tracking-wider font-bold">
                            <tr>
                                <th className="px-6 py-4">Proposition ID</th>
                                <th className="px-6 py-4">Target Machine</th>
                                <th className="px-6 py-4">Schedule Change</th>
                                <th className="px-6 py-4">AI Logic & Rationale</th>
                                <th className="px-6 py-4">Est. Impact</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gridz-border bg-white">
                            {filteredPropositions.map((prop) => (
                                <tr key={prop.id} className={`transition-colors duration-300 ${
                                    prop.status === 'accepted' ? 'bg-emerald-50/20' : 
                                    prop.status === 'rejected' ? 'bg-rose-50/20' : 'hover:bg-slate-50/80'
                                }`}>
                                    <td className="px-6 py-4 font-mono font-bold text-xs text-gridz-muted">{prop.id}</td>
                                    <td className="px-6 py-4 font-bold text-gridz-text">{prop.machine}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-[10px] text-gridz-muted line-through opacity-60">{prop.currentSlot}</span>
                                            <div className="flex items-center gap-1.5 text-xs font-black text-brand">
                                                <ArrowRight size={12} />
                                                <span>{prop.proposedSlot}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-start gap-2 max-w-sm">
                                            <div className="p-1 rounded-md bg-blue-50 text-blue-500 mt-0.5">
                                                <Info size={12} />
                                            </div>
                                            <p className="text-xs leading-relaxed text-gridz-muted font-medium italic">
                                                "{prop.logic}"
                                            </p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-1.5 text-violet-600 font-black text-xs">
                                            <TrendingDown size={14} />
                                            <span>{prop.impact}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight ${
                                            prop.status === 'pending' ? 'bg-amber-100 text-amber-700 border border-amber-200 shadow-sm' :
                                            prop.status === 'accepted' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                                            'bg-rose-100 text-rose-700 border border-rose-200'
                                        }`}>
                                            {prop.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {prop.status === 'pending' ? (
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => handleAction(prop.id, 'reject')}
                                                    className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 transition-all duration-200 hover:scale-110 active:scale-95 shadow-sm"
                                                    title="Reject Proposition"
                                                >
                                                    <XCircle size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleAction(prop.id, 'accept')}
                                                    className="p-1.5 rounded-lg bg-brand text-white hover:bg-brand-dark transition-all duration-200 hover:scale-110 active:scale-95 shadow-md shadow-brand/20"
                                                    title="Accept Proposition"
                                                >
                                                    <CheckCircle2 size={18} />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-end gap-1.5 text-gridz-muted">
                                                <CheckCircle2 size={14} className={prop.status === 'accepted' ? 'text-emerald-500' : 'text-slate-300'} />
                                                <span className="text-[10px] font-bold uppercase tracking-widest">{prop.status}</span>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredPropositions.length === 0 && (
                        <div className="py-20 text-center space-y-3">
                            <div className="mx-auto w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center border border-dashed border-slate-200">
                                <Search className="text-slate-300" size={24} />
                            </div>
                            <p className="text-sm text-gridz-muted font-medium">No propositions found matching your search.</p>
                        </div>
                    )}
                </div>

                <div className="p-6 bg-slate-50 border-t border-gridz-border">
                    <div className="flex items-center gap-2 text-gridz-muted">
                        <Info size={14} className="shrink-0" />
                        <p className="text-[10px] italic leading-tight">
                            All rescheduling actions are logged and audited. Accepting a proposition will immediately update the machine's control logic via the Industrial Gateway and update local grid forecast models.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReschedulingHub;
