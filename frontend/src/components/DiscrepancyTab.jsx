import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, AlertOctagon, ArrowRight, Zap, Gauge, Camera, ShieldAlert } from 'lucide-react';

export default function DiscrepancyTab({ initialExpectedKw = 1150.0, onNavigateToDefect }) {
  const [expectedKw, setExpectedKw] = useState(initialExpectedKw || 1150.0);
  const [actualKw, setActualKw] = useState(720.0);

  const exp = parseFloat(expectedKw) || 0.001;
  const act = parseFloat(actualKw) || 0.0;

  // Power loss calculations
  const deltaKw = Math.max(0, exp - act);
  const discrepancyPct = exp > 0 ? ((exp - act) / exp) * 100 : 0;

  // Classify severity
  const isSurplus = act >= exp;
  const isNormal = !isSurplus && discrepancyPct <= 10.0;
  const isModerate = !isSurplus && discrepancyPct > 10.0 && discrepancyPct <= 25.0;
  const isCritical = !isSurplus && discrepancyPct > 25.0;

  // Quick preset test buttons
  const setTestScenario = (expected, actual) => {
    setExpectedKw(expected);
    setActualKw(actual);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
            Telemetry Discrepancy & Anomaly Alert Engine
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Compares real-time inverter generation meter telemetry against Model 1 atmospheric expectations to detect stealth faults.
          </p>
        </div>

        {/* Quick Test Scenarios */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">Scenarios:</span>
          <button
            onClick={() => setTestScenario(1200, 1180)}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20 transition"
          >
            Normal (Aligned)
          </button>
          <button
            onClick={() => setTestScenario(1100, 920)}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition"
          >
            Moderate Deficit (16%)
          </button>
          <button
            onClick={() => setTestScenario(1250, 680)}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 hover:bg-rose-500/20 transition"
          >
            Critical Fault (45%)
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Inputs (6 cols) */}
        <div className="lg:col-span-6 glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Gauge className="w-4 h-4 text-sky-400" />
            Meter Readings vs Model Forecast
          </h3>

          <div className="space-y-4">
            {/* Expected Power */}
            <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Model 1 Expected Forecast:
                </label>
                <span className="font-mono text-amber-400 font-bold">{expectedKw} kW</span>
              </div>
              <input
                type="range"
                min="0"
                max="1400"
                step="10"
                value={expectedKw}
                onChange={(e) => setExpectedKw(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>Manual override:</span>
                <input
                  type="number"
                  value={expectedKw}
                  onChange={(e) => setExpectedKw(parseFloat(e.target.value) || 0)}
                  className="w-24 bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-right font-mono text-white text-xs"
                />
              </div>
            </div>

            {/* Actual Meter Reading */}
            <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-sky-400" />
                  Actual Inverter Meter Telemetry:
                </label>
                <span className="font-mono text-sky-400 font-bold">{actualKw} kW</span>
              </div>
              <input
                type="range"
                min="0"
                max="1400"
                step="10"
                value={actualKw}
                onChange={(e) => setActualKw(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500"
              />
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>Manual meter reading:</span>
                <input
                  type="number"
                  value={actualKw}
                  onChange={(e) => setActualKw(parseFloat(e.target.value) || 0)}
                  className="w-24 bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-right font-mono text-white text-xs"
                />
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-4 text-xs font-mono">
            <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-400 block mb-1">Instantaneous Deficit</span>
              <span className={`text-xl font-bold ${isCritical ? 'text-rose-400' : isModerate ? 'text-amber-400' : 'text-emerald-400'}`}>
                {isSurplus ? '+0.0 kW' : `-${deltaKw.toFixed(1)} kW`}
              </span>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-400 block mb-1">Deficit Percentage</span>
              <span className={`text-xl font-bold ${isCritical ? 'text-rose-400' : isModerate ? 'text-amber-400' : 'text-emerald-400'}`}>
                {isSurplus ? '0.0%' : `${discrepancyPct.toFixed(1)}%`}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Diagnostic Alert & Recommendations (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* Main Alert Card */}
          <div
            className={`glass-panel rounded-2xl p-6 border shadow-xl transition-all ${
              isCritical
                ? 'bg-rose-950/30 border-rose-500/40'
                : isModerate
                ? 'bg-amber-950/30 border-amber-500/40'
                : 'bg-emerald-950/30 border-emerald-500/40'
            }`}
          >
            <div className="flex items-center space-x-3.5 mb-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  isCritical
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : isModerate
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {isCritical ? (
                  <AlertOctagon className="w-6 h-6 animate-pulse" />
                ) : isModerate ? (
                  <AlertTriangle className="w-6 h-6" />
                ) : (
                  <CheckCircle2 className="w-6 h-6" />
                )}
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                  {isCritical ? 'Critical Anomaly Detected' : isModerate ? 'Performance Warning' : 'Optimal Alignment'}
                </span>
                <h3 className="text-lg font-bold text-white">
                  {isCritical
                    ? 'Severe Generation Deficit (> 25%)'
                    : isModerate
                    ? 'Moderate Performance Variance (10% - 25%)'
                    : 'Telemetry Within Nominal Tolerance (≤ 10%)'}
                </h3>
              </div>
            </div>

            {/* Description */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs leading-relaxed space-y-2">
              <p className="text-slate-200">
                {isCritical ? (
                  <span className="text-rose-300 font-semibold block mb-1">
                    ⚠️ High Probability of Physical Hardware Failure or Heavy Localized Shading!
                  </span>
                ) : isModerate ? (
                  <span className="text-amber-300 font-semibold block mb-1">
                    ⚡ Atmospheric condition indicates sub-optimal generation efficiency.
                  </span>
                ) : (
                  <span className="text-emerald-300 font-semibold block mb-1">
                    ✅ Grid-tie inverters are tracking the maximum power point (MPPT) faithfully.
                  </span>
                )}
                {isCritical
                  ? `The actual power reading (${actualKw} kW) is ${discrepancyPct.toFixed(1)}% below the Model 1 atmospheric prediction (${expectedKw} kW). Inverter string logs suggest potential bypass diode failure, burned solar cells, or complete string offline.`
                  : isModerate
                  ? `The current output is trailing theoretical irradiance expectation by ${discrepancyPct.toFixed(1)}%. Typical causes include surface dust accumulation, bird droppings, or high module thermal resistance.`
                  : 'Power output corresponds with irradiance, ambient temperature, and module thermal model.'}
              </p>
            </div>

            {/* Action Trigger */}
            {isCritical && (
              <div className="mt-5 space-y-3">
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>
                    <strong>Automated SOP Recommendation:</strong> Immediate panel imagery upload and thermal drone inspection recommended.
                  </span>
                </div>

                <button
                  onClick={onNavigateToDefect}
                  className="w-full py-3 px-4 rounded-xl font-bold text-slate-950 bg-gradient-to-r from-rose-400 via-amber-400 to-amber-500 hover:from-rose-300 hover:to-amber-400 transition shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>👉 Go to Tab 2: Upload Panel Imagery for AI Diagnosis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {isModerate && (
              <div className="mt-5">
                <button
                  onClick={onNavigateToDefect}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 transition shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer text-xs"
                >
                  <Camera className="w-4 h-4" />
                  <span>Check Panel Surface for Soiling / Bird-drops</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
