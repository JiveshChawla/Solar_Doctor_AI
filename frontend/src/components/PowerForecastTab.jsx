import React, { useState, useEffect } from 'react';
import { Sun, Thermometer, Clock, Calendar, Zap, CheckCircle, Flame, Activity, ArrowRight, Save } from 'lucide-react';

export default function PowerForecastTab({ onNavigateToDiscrepancy }) {
  const [irradiance, setIrradiance] = useState(0.85);
  const [ambientTemp, setAmbientTemp] = useState(28.0);
  const [moduleTemp, setModuleTemp] = useState(42.0);
  const [hour, setHour] = useState(13);
  const [day, setDay] = useState(15);
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const presets = [
    { label: '☀️ Peak Noon Summer', irr: 1.05, amb: 34.0, mod: 54.0, hr: 13, dy: 15 },
    { label: '⛅ Overcast Morning', irr: 0.35, amb: 21.0, mod: 26.0, hr: 9, dy: 8 },
    { label: '🔥 Desert Afternoon', irr: 0.95, amb: 41.0, mod: 62.0, hr: 14, dy: 20 },
    { label: '🌅 Winter Twilight', irr: 0.18, amb: 14.0, mod: 16.0, hr: 17, dy: 3 },
  ];

  const applyPreset = (preset) => {
    setIrradiance(preset.irr);
    setAmbientTemp(preset.amb);
    setModuleTemp(preset.mod);
    setHour(preset.hr);
    setDay(preset.dy);
  };

  const handlePredict = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/predict-power', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          irradiance: parseFloat(irradiance),
          ambient_temp: parseFloat(ambientTemp),
          module_temp: parseFloat(moduleTemp),
          hour: parseInt(hour),
          day: parseInt(day),
          notes: notes.trim() || undefined
        }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Prediction failed');
      }
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Run initial prediction on mount
  useEffect(() => {
    handlePredict();
  }, []);

  // Gauge calculation (assuming 1300 kW scale)
  const maxKw = 1350;
  const currentKw = result ? result.predicted_kw : 0;
  const gaugePct = Math.min(100, Math.max(0, (currentKw / maxKw) * 100));

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-amber-400" />
            Numerical Power Generation Forecaster
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Model 1 (XGBoost Regressor) trained on multi-spectral irradiance, ambient temperature, and cell thermal dynamics.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">Presets:</span>
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => applyPreset(p)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800/90 text-slate-300 hover:text-amber-300 hover:bg-slate-700/80 border border-slate-700 transition"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-xs underline hover:text-rose-100">Dismiss</button>
        </div>
      )}

      {/* Main Grid: Left Controls, Right Output Gauge & Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Environmental Input Controls (7 cols) */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-400" />
              Atmospheric & Telemetry Inputs
            </h3>
            <span className="text-xs text-slate-400 font-mono">5 Features • Model 1</span>
          </div>

          <form onSubmit={handlePredict} className="space-y-5">
            {/* 1. Solar Irradiance */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-400" />
                  Solar Irradiance (GHI)
                </label>
                <span className="font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {irradiance} kW/m²
                </span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.50"
                step="0.01"
                value={irradiance}
                onChange={(e) => setIrradiance(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                <span>0.0 (Night / Fog)</span>
                <span>0.75 (Nominal)</span>
                <span>1.50 (Peak Tropical)</span>
              </div>
            </div>

            {/* 2 & 3. Ambient & Module Temperature */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Thermometer className="w-4 h-4 text-sky-400" />
                    Ambient Temp
                  </label>
                  <span className="font-mono text-sky-400 font-bold">{ambientTemp}°C</span>
                </div>
                <input
                  type="range"
                  min="-10.0"
                  max="60.0"
                  step="0.5"
                  value={ambientTemp}
                  onChange={(e) => setAmbientTemp(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500"
                />
                <input
                  type="number"
                  min="-10.0"
                  max="60.0"
                  step="0.5"
                  value={ambientTemp}
                  onChange={(e) => setAmbientTemp(parseFloat(e.target.value))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-2 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" />
                    Module Temp
                  </label>
                  <span className="font-mono text-orange-400 font-bold">{moduleTemp}°C</span>
                </div>
                <input
                  type="range"
                  min="-10.0"
                  max="90.0"
                  step="0.5"
                  value={moduleTemp}
                  onChange={(e) => setModuleTemp(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <input
                  type="number"
                  min="-10.0"
                  max="90.0"
                  step="0.5"
                  value={moduleTemp}
                  onChange={(e) => setModuleTemp(parseFloat(e.target.value))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* 4 & 5. Hour & Day */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    Hour of Day (0-23)
                  </label>
                  <span className="font-mono text-emerald-400 font-bold">{hour}:00</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="23"
                  step="1"
                  value={hour}
                  onChange={(e) => setHour(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div className="space-y-2 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-400" />
                    Day of Month (1-31)
                  </label>
                  <span className="font-mono text-indigo-400 font-bold">Day {day}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="31"
                  step="1"
                  value={day}
                  onChange={(e) => setDay(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>
            </div>

            {/* Optional Notes */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">Log Notes / Site Observations (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Inverter String 4B - Solar tracking azimuth active"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-semibold text-slate-950 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 hover:from-amber-300 hover:to-amber-400 transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Activity className="w-4 h-4 animate-spin" />
                  Calculating XGBoost Inference...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-slate-950" />
                  Calculate & Log Power Generation (kW)
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Real-time Gauge & Telemetry Breakdown (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Main Power Output Metric Card */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Predicted Yield</span>
              {result && (
                <span className="text-xs font-mono text-slate-400">Record #{result.record_id}</span>
              )}
            </div>

            {/* Power Output Value */}
            <div className="text-center py-4">
              <div className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-amber-200 to-amber-400 bg-clip-text text-transparent font-mono">
                {currentKw.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                <span className="text-2xl font-semibold text-amber-400 ml-2">kW</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Equivalent to ~{(currentKw * 1000).toLocaleString()} Watts instantaneous DC plant power
              </p>
            </div>

            {/* Visual Gauge Bar */}
            <div className="space-y-1.5 mt-2">
              <div className="flex justify-between text-xs text-slate-400 font-mono">
                <span>Capacity Gauge</span>
                <span className="text-amber-400 font-semibold">{gaugePct.toFixed(1)}% of 1.35 MW Peak</span>
              </div>
              <div className="w-full h-3.5 bg-slate-800/80 rounded-full p-0.5 border border-slate-700/60 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all duration-500 ease-out shadow-sm"
                  style={{ width: `${gaugePct}%` }}
                />
              </div>
            </div>

            {/* Operational Status Pill */}
            {result && (
              <div className="mt-5 p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">Plant Status:</span>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  result.predicted_kw > 800
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : result.predicted_kw > 300
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                  {result.efficiency_status}
                </span>
              </div>
            )}
          </div>

          {/* Efficiency & Thermal Dynamics Card */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl space-y-4">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-400" />
              Efficiency & Thermal Derating Breakdown
            </h4>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block mb-1">Performance Ratio (PR)</span>
                <span className="text-lg font-bold font-mono text-emerald-400">
                  {result ? result.performance_ratio_pct : 0}%
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Atmospheric efficiency</span>
              </div>

              <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block mb-1">Cell Thermal Derate</span>
                <span className="text-lg font-bold font-mono text-rose-400">
                  -{result ? result.thermal_derate_pct : 0}%
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Loss over 25°C STC</span>
              </div>
            </div>

            {/* Quick Action to Telemetry Discrepancy */}
            {onNavigateToDiscrepancy && result && (
              <button
                onClick={() => onNavigateToDiscrepancy(result.predicted_kw)}
                className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700/80 text-amber-300 border border-amber-500/20 hover:border-amber-500/40 transition flex items-center justify-center gap-2"
              >
                <span>Compare against Actual Meter Reading</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
