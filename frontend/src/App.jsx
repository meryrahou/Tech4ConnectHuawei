import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { 
  Zap, Sun, Wind, Thermometer, AlertTriangle, ShieldCheck, Leaf 
} from 'lucide-react';

const App = () => {
  const [telemetry, setTelemetry] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('/api/telemetry/latest');
        const data = response.data;
        
        // Call Prediction API using historical lags from the response
        let predictedValue = data.metrics.power_consumption;
        try {
          const predRes = await axios.post('/api/predict', {
            voltage: data.metrics.voltage,
            reactive_power: data.metrics.reactive_power,
            power_factor: data.metrics.power_factor,
            solar_power: data.metrics.solar_power,
            wind_power: data.metrics.wind_power,
            temperature: data.metrics.temperature,
            humidity: data.metrics.humidity,
            ...data.history
          });
          predictedValue = predRes.data.predicted_consumption_kw;
        } catch (e) {
          console.error("Prediction failed:", e);
        }

        setTelemetry(data);
        
        // Update history for chart
        setHistory(prev => {
          const newPoint = {
            time: new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            power: data.metrics.power_consumption,
            solar: data.metrics.solar_power,
            predicted: predictedValue,
          };
          const updated = [...prev, newPoint];
          return updated.slice(-20);
        });
        
        setLoading(false);
      } catch (error) {
        console.error("Error fetching telemetry:", error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="loading">Initializing Peak-Master Stream...</div>;

  return (
    <div className="dashboard-container">
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Zap color="#007aff" />
          <h1 style={{ fontSize: '20px', margin: 0 }}>PEAK-MASTER CORE v2.1</h1>
        </div>
        <div style={{ display: 'flex', gap: '20px' }}>
          <div style={{ color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} />
            Momentum Analysis Active
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            {new Date(telemetry?.timestamp).toLocaleString()}
          </div>
        </div>
      </header>

      <aside className="sidebar">
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>ALERTS & STATUS</h3>
          {telemetry?.alerts.length > 0 ? (
            telemetry.alerts.map((alert, idx) => (
              <div key={idx} className={`alert-item alert-${alert.type}`}>
                <AlertTriangle size={16} />
                <span style={{ fontSize: '13px' }}>{alert.message}</span>
              </div>
            ))
          ) : (
            <div className="alert-item" style={{ backgroundColor: '#1e1e23', color: 'var(--accent-green)', border: '1px solid #27272a' }}>
              <ShieldCheck size={16} />
              <span style={{ fontSize: '13px' }}>Operational Nominal</span>
            </div>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>SUSTAINABILITY</h3>
          <div className="stat-card" style={{ background: 'linear-gradient(135deg, #1e3a1e 0%, #1e1e23 100%)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Leaf size={16} color="#34c759" />
              <span style={{ fontSize: '12px', color: '#34c759' }}>CO2 OFFSET</span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{telemetry?.sustainability?.co2_saved_kg || 0} kg</div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Actual Consumption</div>
            <div className="stat-value" style={{ color: 'var(--accent-blue)' }}>{telemetry?.metrics.power_consumption.toFixed(2)} kW</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Peak-Master Forecast</div>
            <div className="stat-value" style={{ color: '#ff3b30' }}>{history[history.length-1]?.predicted?.toFixed(2)} kW</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Solar Output</div>
            <div className="stat-value" style={{ color: 'var(--accent-orange)' }}>{telemetry?.metrics.solar_power.toFixed(2)} kW</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Grid Health</div>
            <div className="stat-value">{telemetry?.metrics.voltage.toFixed(1)} V</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Env Temp</div>
            <div className="stat-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Thermometer size={20} />
              {telemetry?.metrics.temperature.toFixed(1)}°C
            </div>
          </div>
        </div>

        <div className="chart-card">
          <h3 style={{ marginBottom: '24px', fontSize: '16px' }}>Real-time Industrial Load vs Peak-Master Forecast</h3>
          <div style={{ height: '350px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007aff" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#007aff" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPred" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff3b30" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#ff3b30" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="time" stroke="#a1a1aa" fontSize={12} />
                <YAxis stroke="#a1a1aa" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e1e23', border: '1px solid #27272a', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="power" stroke="#007aff" fillOpacity={1} fill="url(#colorPower)" name="Actual (kW)" strokeWidth={2} />
                <Area type="monotone" dataKey="predicted" stroke="#ff3b30" strokeDasharray="5 5" fillOpacity={1} fill="url(#colorPred)" name="Forecast (kW)" strokeWidth={2} />
                <Line type="monotone" dataKey="solar" stroke="#ff9500" dot={false} name="Solar (kW)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
