import React, { useState, useEffect } from 'react';
import {
    Search,
    Filter,
    Download,
    Plus,
    ChevronLeft,
    ChevronRight,
    TrendingUp,
    TrendingDown,
    Activity,
    Zap,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { getSensors, predictMaintenance, getForecastKpis, getNetworkQuality } from '../utils/api';

const chartData = [
    { time: '00:00', val: 210 }, { time: '04:00', val: 215 }, { time: '08:00', val: 205 },
    { time: '12:00', val: 220 }, { time: '16:00', val: 218 }, { time: '20:00', val: 210 },
    { time: '23:59', val: 212 },
];

const Sensors = () => {
    const [sensors, setSensors] = useState([]);
    const [selectedSensor, setSelectedSensor] = useState(null);
    const [forecastStats, setForecastStats] = useState(null);
    const [networkQuality, setNetworkQuality] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchMaintenance = async (sensor) => {
        try {
            // Mapping mockup data to Model 04 inputs
            const payload = {
                Air_temperature: Number(sensor.air_temp || 298.1),
                Process_temperature: Number(sensor.proc_temp || 308.1),
                Rotational_speed: Number(sensor.rpm || 1500),
                Torque: Number(sensor.torque || 40),
                Tool_wear: Number(sensor.tool_wear || 0),
                Type_mapped: Number(sensor.type_mapped || 1)
            };
            const res = await predictMaintenance(payload);
            setMaintenanceData(res.data);
            
            // Map the machine's live variables to approximate electrical signals for the Autoencoder Diagnostics
            // (Simulating how mechanical stress correlates with power draw variations for the UI demo)
            const electricalPayload = {
                Voltage_V: 230 + (sensor.torque * 0.05), // Torque spikes slightly affect local voltage drop
                Current_A: 15 + (sensor.rpm * 0.01),      // Higher RPM draws more current
                Power_kW: 3.5 + (sensor.torque * 0.02),  // Power correlates with torque load
                Power_Factor: Math.max(0.7, 0.95 - (sensor.tool_wear * 0.001)) // Wear slightly degrades efficiency
            };
            
            const reqNetwork = await getNetworkQuality(electricalPayload);
            setNetworkQuality(reqNetwork.data);

        } catch (e) {
            console.error("Maintenance Predict Error", e);
        }
    };

    const fetchData = async () => {
        try {
            const [sensorsRes, forecastRes] = await Promise.all([
                getSensors(),
                getForecastKpis()
            ]);
            setSensors(sensorsRes.data);
            if (forecastRes.data && forecastRes.data.stats) {
                setForecastStats(forecastRes.data.stats);
            }
            if (networkRes.data) {
                setNetworkQuality(networkRes.data);
            }
            if (sensorsRes.data.length > 0) {
                if (!selectedSensor) {
                    const firstSensor = sensorsRes.data[0];
                    setSelectedSensor(firstSensor);
                    fetchMaintenance(firstSensor);
                } else {
                    // Find the updated version of the currently selected machine so the UI doesn't jump
                    const updatedSensor = sensorsRes.data.find(s => s.identifier === selectedSensor.identifier) || sensorsRes.data[0];
                    setSelectedSensor(updatedSensor);
                    // Re-trigger the ML panel with the newly polled telemetry
                    fetchMaintenance(updatedSensor);
                }
            }
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000); // Poll every 10s for AE updates
        return () => clearInterval(interval);
    }, []);

    const [maintenanceData, setMaintenanceData] = useState(null);

    const handleSelectSensor = (sensor) => {
        setSelectedSensor(sensor);
        setMaintenanceData(null);
        fetchMaintenance(sensor);
    };

    if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand"></div></div>;

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Smart Meters & IoT Sensors</h1>
                <p className="text-gridz-muted mt-1">Real-time monitoring and anomaly detection</p>
            </div>

            {/* KPI Overlays */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Active Meters', value: sensors.length ? sensors.length.toLocaleString() : '...', change: '', icon: CheckCircle2, color: 'text-brand', bg: 'bg-brand/10' },
                    { label: 'Autoencoder Status', value: networkQuality ? networkQuality.status : '...', change: '', icon: Activity, color: networkQuality?.status === 'Normal' ? 'text-emerald-500' : 'text-amber-500', bg: networkQuality?.status === 'Normal' ? 'bg-emerald-50' : 'bg-amber-50' },
                    { label: 'Anomaly Score (P95)', value: networkQuality ? networkQuality.score.toFixed(3) : '...', change: '', icon: AlertCircle, color: networkQuality?.score > 0.5 ? 'text-rose-500' : 'text-brand', bg: networkQuality?.score > 0.5 ? 'bg-rose-50' : 'bg-brand/10' },
                    { label: 'Grid Utilization', value: forecastStats ? `${forecastStats.utilization_pct}%` : '...', change: '', icon: Zap, color: 'text-blue-500', bg: 'bg-blue-50' },
                ].map((kpi, i) => (
                    <div key={i} className="card flex items-center justify-between p-5">
                        <div>
                            <p className="text-xs text-gridz-muted mb-1 font-medium">{kpi.label}</p>
                            <p className="text-2xl font-bold">{kpi.value}</p>
                            {kpi.change && (
                                <div className="flex items-center gap-1 mt-2">
                                    {kpi.change.includes('+') ? <TrendingUp size={12} className="text-brand" /> : <TrendingDown size={12} className="text-rose-500" />}
                                    <span className={`text-[10px] font-bold ${kpi.change.includes('+') ? 'text-brand' : 'text-rose-500'}`}>{kpi.change} <span className="text-gridz-muted font-normal">vs last hour</span></span>
                                </div>
                            )}
                        </div>
                        <div className={`p-3 rounded-full ${kpi.bg} ${kpi.color}`}>
                            <kpi.icon size={24} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Table Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 card !p-0 overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-gridz-border space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <h3 className="font-bold text-lg">Meters lists</h3>
                            <div className="flex items-center gap-2">
                                <button className="px-4 py-2 rounded-lg border border-gridz-border text-xs font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors">
                                    <Filter size={14} /> <span>Filters</span>
                                </button>
                                <button className="px-4 py-2 rounded-lg border border-gridz-border text-xs font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors">
                                    <Download size={14} /> <span>Export</span>
                                </button>
                                <button className="px-4 py-1.5 rounded-lg bg-brand text-white text-xs font-bold flex items-center gap-2 hover:bg-brand-dark transition-colors">
                                    <Plus size={14} /> <span>Add Machine</span>
                                </button>
                            </div>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gridz-muted" size={18} />
                            <input
                                type="text"
                                placeholder="Search by ID, name or sector..."
                                className="w-full bg-slate-50 border border-gridz-border rounded-xl py-2.5 pl-10 pr-4 outline-none focus:ring-2 focus:ring-brand/20 transition-all text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 border-b border-gridz-border text-gridz-muted text-[11px] uppercase tracking-wider font-bold">
                                <tr>
                                    <th className="px-6 py-4 w-10"><input type="checkbox" className="rounded" /></th>
                                    <th className="px-6 py-4">Identifier</th>
                                    <th className="px-6 py-4">Sensor</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Sector</th>
                                    <th className="px-6 py-4">Rotational Speed</th>
                                    <th className="px-6 py-4">Tool Wear</th>
                                    <th className="px-6 py-4">Health (AI)</th>
                                    <th className="px-6 py-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gridz-border">
                                {sensors.map((sensor, i) => {
                                    // Directly pull the live ML evaluation from the backend pulse
                                    const health = sensor.ml_health || 'Healthy';
                                    
                                    const healthColor = health === 'Healthy' ? 'bg-emerald-100 text-emerald-700' : (health === 'Warning' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-700');
                                    
                                    return (
                                        <tr
                                            key={i}
                                            onClick={() => handleSelectSensor(sensor)}
                                            className={`hover:bg-brand/5 cursor-pointer transition-colors ${selectedSensor?.identifier === sensor.identifier ? 'bg-brand/5 border-l-4 border-l-brand' : ''}`}
                                        >
                                            <td className="px-6 py-4"><input type="checkbox" className="rounded" /></td>
                                            <td className="px-6 py-4 font-bold text-gridz-text">{sensor.identifier}</td>
                                            <td className="px-6 py-4 text-xs font-medium text-gridz-muted">{sensor.sensor}</td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${sensor.status === 'Active' ? 'bg-slate-100 text-slate-600' : 'bg-rose-50 text-rose-500'}`}>
                                                    {sensor.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-xs text-gridz-muted">{sensor.sector}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-gridz-text">{sensor.rpm} RPM</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className={`font-bold ${health === 'Failing' ? 'text-rose-500' : health === 'Warning' ? 'text-amber-500' : 'text-emerald-500'}`}>{sensor.tool_wear} / 250</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight shadow-sm border border-black/5 ${healthColor}`}>
                                                    {health}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-gridz-muted text-[10px] font-bold hover:bg-slate-100 transition-colors">Details</button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="p-6 border-t border-gridz-border flex items-center justify-between">
                        <span className="text-xs text-gridz-muted">1 - {sensors.length} of 40 items</span>
                        <div className="flex items-center gap-2">
                            <button className="p-2 border border-gridz-border rounded-lg text-gridz-muted hover:bg-slate-50"><ChevronLeft size={16} /></button>
                            <button className="p-2 border border-gridz-border rounded-lg text-gridz-muted hover:bg-slate-50"><ChevronRight size={16} /></button>
                        </div>
                    </div>
                </div>

                {/* Detail Panel */}
                <div className="lg:col-span-4 space-y-6">
                    {selectedSensor ? (
                        <div className="card space-y-6 animate-in md:fade-in md:slide-in-from-right-4 duration-500 sticky top-24">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="font-black text-xl">{selectedSensor.identifier}</h3>
                                    <div className="flex items-center gap-2 text-xs text-gridz-muted mt-1">
                                        <Activity size={12} />
                                        <span>{selectedSensor.sector}</span>
                                    </div>
                                </div>
                                <span className="text-[10px] text-gridz-muted font-medium bg-slate-50 px-2 py-1 rounded-full border border-slate-100">Now</span>
                            </div>

                            <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-gridz-muted">MACHINE TELEMETRY</h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <p className="text-[9px] text-gridz-muted font-bold uppercase">Air Temp</p>
                                        <p className="text-sm font-bold">{selectedSensor.air_temp}°K</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <p className="text-[9px] text-gridz-muted font-bold uppercase">Proc Temp</p>
                                        <p className="text-sm font-bold">{selectedSensor.proc_temp}°K</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <p className="text-[9px] text-gridz-muted font-bold uppercase">Torque</p>
                                        <p className="text-sm font-bold">{selectedSensor.torque} Nm</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <p className="text-[9px] text-gridz-muted font-bold uppercase">Tool Wear</p>
                                        <p className="text-sm font-bold">{selectedSensor.tool_wear} / 250</p>
                                    </div>
                                </div>
                            </div>

                            <div className={`p-4 rounded-xl space-y-4 border transition-colors duration-500 ${
                                maintenanceData?.predicted_failure_mode === 'Healthy' 
                                    ? 'bg-brand-light border-brand/20' 
                                    : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'bg-amber-50 border-amber-200' : 'bg-rose-50 border-rose-200')
                            }`}>
                                <div className="flex items-center justify-between">
                                    <div className={`flex items-center gap-2 ${
                                        maintenanceData?.predicted_failure_mode === 'Healthy' 
                                            ? 'text-brand' 
                                            : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'text-amber-600' : 'text-rose-600')
                                    }`}>
                                        <Zap size={16} fill="currentColor" />
                                        <span className="font-bold text-sm">Predictive RUL</span>
                                    </div>
                                    {maintenanceData && (
                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                            maintenanceData.predicted_failure_mode === 'Healthy' 
                                                ? 'bg-brand/10 text-brand' 
                                                : (maintenanceData.predicted_failure_mode === 'Warning' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-600')
                                        }`}>
                                            {maintenanceData.survival_probability_50min}% SURVIVAL
                                        </span>
                                    )}
                                </div>
                                
                                <div className="space-y-3">
                                    <div className="flex justify-between items-end">
                                        <p className={`text-[10px] font-bold uppercase tracking-tight ${
                                            maintenanceData?.predicted_failure_mode === 'Healthy' 
                                                ? 'text-brand-deep' 
                                                : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'text-amber-800' : 'text-rose-800')
                                        }`}>Remaining Life Capacity</p>
                                        <span className={`text-xs font-black ${maintenanceData?.predicted_failure_mode === 'Healthy' ? 'text-brand' : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'text-amber-600' : 'text-rose-600')}`}>
                                            {maintenanceData ? maintenanceData.life_capacity_percent : 0}%
                                        </span>
                                    </div>
                                    <div className={`h-2 w-full rounded-full overflow-hidden ${
                                        maintenanceData?.predicted_failure_mode === 'Healthy' 
                                            ? 'bg-brand/10' 
                                            : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'bg-amber-100' : 'bg-rose-100')
                                    }`}>
                                        <div 
                                            className={`h-full transition-all duration-1000 ${maintenanceData?.predicted_failure_mode === 'Healthy' ? 'bg-brand' : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'bg-amber-500' : 'bg-rose-500')}`}
                                            style={{ width: `${maintenanceData ? maintenanceData.life_capacity_percent : 0}%` }}
                                        ></div>
                                    </div>
                                    <div className="flex justify-between">
                                        <div className="space-y-1">
                                            <p className={`text-[10px] font-bold opacity-60 uppercase ${
                                                maintenanceData?.predicted_failure_mode === 'Healthy' 
                                                    ? 'text-brand-deep' 
                                                    : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'text-amber-800' : 'text-rose-800')
                                            }`}>Est. RUL</p>
                                            <p className={`text-lg font-black ${
                                                maintenanceData?.predicted_failure_mode === 'Healthy' 
                                                    ? 'text-brand-deep' 
                                                    : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'text-amber-900' : 'text-rose-900')
                                            }`}>{maintenanceData?.rul_minutes_remaining || '--'} MIN</p>
                                        </div>
                                        <div className="text-right space-y-1">
                                            <p className={`text-[10px] font-bold opacity-60 uppercase ${
                                                maintenanceData?.predicted_failure_mode === 'Healthy' 
                                                    ? 'text-brand-deep' 
                                                    : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'text-amber-800' : 'text-rose-800')
                                            }`}>Failure Mode</p>
                                            <p className={`text-sm font-black p-1 px-2 rounded-lg ${maintenanceData?.predicted_failure_mode === 'Healthy' ? 'bg-brand/10 text-brand' : (maintenanceData?.predicted_failure_mode === 'Warning' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700')}`}>
                                                {maintenanceData?.predicted_failure_mode || 'ANALYZING...'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* New Signal Quality Diagnostics Panel */}
                            {networkQuality && (
                                <div className="space-y-4 pt-4 border-t border-slate-100">
                                    <div className="flex justify-between items-center">
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-gridz-muted">SIGNAL QUALITY DIAGNOSTICS</h4>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                            networkQuality.is_anomaly ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                                        }`}>{networkQuality.type}</span>
                                    </div>
                                    <div className="space-y-3">
                                        {[
                                            { key: 'Voltage_V', label: 'Voltage', unit: 'V' },
                                            { key: 'Current_A', label: 'Current', unit: 'A' },
                                            { key: 'Power_kW', label: 'Active Power', unit: 'kW' },
                                            { key: 'Power_Factor', label: 'Power Factor', unit: '' }
                                        ].map(sig => {
                                            const val = networkQuality.signals[sig.key];
                                            const errCont = networkQuality.signal_contributions[sig.key] || 0;
                                            
                                            // Max historical error contribution approx 3.0 for normalization
                                            const maxErrExpected = 3.0; 
                                            const errPct = Math.min(100, Math.max(2, (errCont / maxErrExpected) * 100));
                                            
                                            // Determine color based on contribution
                                            const barColor = errCont > 1.2 ? 'bg-rose-500' : (errCont > 0.6 ? 'bg-amber-400' : 'bg-emerald-400');
                                            
                                            return (
                                                <div key={sig.key} className="space-y-1">
                                                    <div className="flex justify-between items-end text-xs">
                                                        <span className="font-medium text-slate-600">{sig.label}</span>
                                                        <span className="font-mono font-bold text-slate-800">{val.toFixed(2)}{sig.unit}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                            <div 
                                                                className={`h-full ${barColor} transition-all duration-700`}
                                                                style={{ width: `${errPct}%` }}
                                                            ></div>
                                                        </div>
                                                        <span className="text-[9px] w-6 text-right text-slate-400 font-mono">
                                                            {errCont.toFixed(2)}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <button className="w-full btn-primary justify-center text-sm py-3 mt-4">
                                Generate Service Ticket
                            </button>
                        </div>
                    ) : (
                        <div className="card h-[500px] flex flex-col items-center justify-center text-center space-y-4 text-gridz-muted">
                            <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center border border-dashed border-slate-200">
                                <Activity size={40} className="opacity-20" />
                            </div>
                            <p className="font-medium">Select a meter to view details</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Sensors;
