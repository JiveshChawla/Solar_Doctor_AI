import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle2, AlertTriangle, AlertOctagon, ShieldCheck, RefreshCw, Layers, Wrench, Check, Snowflake } from 'lucide-react';

export default function ImageDefectTab() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeImageView, setActiveImageView] = useState('annotated');
  const [resolving, setResolving] = useState(false);
  const [resolvedSuccess, setResolvedSuccess] = useState(false);

  const fileInputRef = useRef(null);

  // Quick Preset Sample Images for all 6 conditions
  const samplePresets = [
    { label: '🟢 Clean Panel', path: '/uploads/sample_clean.jpg', name: 'sample_clean.jpg' },
    { label: '🟡 Heavy Dust', path: '/uploads/sample_dusty.jpg', name: 'sample_dusty.jpg' },
    { label: '🟡 Bird Stains', path: '/uploads/sample_bird_drop.jpg', name: 'sample_bird_drop.jpg' },
    { label: '❄️ Snow Covered', path: '/uploads/sample_snow_covered.jpg', name: 'sample_snow_covered.jpg' },
    { label: '🔴 Cracked Glass', path: '/uploads/sample_physical_damage.jpg', name: 'sample_physical_damage.jpg' },
    { label: '🔴 Electrical Burn', path: '/uploads/sample_electrical_damage.jpg', name: 'sample_electrical_damage.jpg' },
  ];

  const handleFileChange = (file) => {
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
    setResolvedSuccess(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const loadSample = async (sample) => {
    try {
      const res = await fetch(sample.path);
      const blob = await res.blob();
      const file = new File([blob], sample.name, { type: 'image/jpeg' });
      handleFileChange(file);
    } catch {
      setError(`Failed to load preset ${sample.label}`);
    }
  };

  const handleRunDiagnostic = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setError(null);
    setResolvedSuccess(false);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await fetch('/api/v1/inspect-image', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Diagnostic inspection failed');
      }

      const data = await res.json();
      setResult(data);
      setActiveImageView(data.annotated_image_url ? 'annotated' : 'original');
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleResolve = async () => {
    if (!result || !result.record_id) return;
    setResolving(true);
    try {
      const res = await fetch(`/api/v1/inspections/${result.record_id}/resolve`, {
        method: 'PATCH',
      });
      if (res.ok) {
        setResult((prev) => ({ ...prev, status: 'Resolved' }));
        setResolvedSuccess(true);
      }
    } catch (err) {
      setError('Failed to mark inspection as resolved.');
    } finally {
      setResolving(false);
    }
  };

  const isSafe = result && (result.severity === 'Safe' || result.detected_defect.toLowerCase().includes('clean'));
  const isSnow = result && result.condition === 'Snow-Covered';
  const isDanger = result && (result.severity === 'Critical Danger' || result.severity === 'Critical Hazard');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-amber-400" />
            Check Panel Health (AI Vision Doctor)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Detects Clean, Dust, Bird-drops, Snow, Cracks, and Electrical Hotspots using Ultralytics YOLO & Softmax heuristics.
          </p>
        </div>

        {/* Sample Quick Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">1-Click Test:</span>
          {samplePresets.map((s) => (
            <button
              key={s.label}
              onClick={() => loadSample(s)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800/90 text-slate-200 hover:text-amber-300 hover:bg-slate-700/80 border border-slate-700 transition"
            >
              {s.label}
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

      {/* Upload Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-7 text-center cursor-pointer transition-all ${
          previewUrl
            ? 'border-slate-700 bg-slate-900/30 hover:border-amber-500/50'
            : 'border-slate-700 hover:border-amber-400 bg-slate-900/40 hover:bg-slate-900/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => e.target.files && handleFileChange(e.target.files[0])}
        />
        <div className="flex flex-col items-center justify-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-200">
              Drop a photo of your solar panel here, or <span className="text-amber-400 underline">browse</span>
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Supports JPG, PNG, WEBP from smartphone or drone</p>
          </div>
          {selectedFile && (
            <span className="text-xs font-mono font-medium text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
              Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </span>
          )}
        </div>
      </div>

      {/* Action Button */}
      {selectedFile && !result && (
        <button
          onClick={handleRunDiagnostic}
          disabled={analyzing}
          className="w-full py-3 px-4 rounded-xl font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {analyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              AI Doctor Examining Panel Surface...
            </>
          ) : (
            <>
              <Layers className="w-4 h-4" />
              Check Panel Health Now
            </>
          )}
        </button>
      )}

      {/* Large Diagnostic Banner */}
      {result && (
        <div
          className={`p-5 rounded-2xl border transition-all ${
            isSafe
              ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
              : isSnow
              ? 'bg-sky-950/40 border-sky-500/50 text-sky-200'
              : isDanger
              ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
              : 'bg-amber-950/40 border-amber-500/50 text-amber-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  isSafe
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : isSnow
                    ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                    : isDanger
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                }`}
              >
                {isSafe ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : isSnow ? (
                  <Snowflake className="w-6 h-6" />
                ) : isDanger ? (
                  <AlertOctagon className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>
              <div>
                <span className="text-xs uppercase font-bold tracking-wider opacity-80">Doctor's Diagnosis</span>
                <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  <span>{result.detected_defect}</span>
                  <span className="text-xs font-normal px-2.5 py-0.5 rounded-full border border-current">
                    {result.severity}
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-1">{result.simple_description}</p>
              </div>
            </div>

            {/* Confidence score progress bar */}
            <div className="sm:text-right min-w-[200px] space-y-1">
              <div className="flex justify-between sm:justify-end gap-2 text-xs font-mono">
                <span className="text-slate-400">Confidence:</span>
                <span className="font-bold text-white">{result.confidence_pct}%</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    isSafe ? 'bg-emerald-400' : isSnow ? 'bg-sky-400' : isDanger ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.min(100, result.confidence_pct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Two-Column Detail View */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Visual Image View (6 cols) */}
          <div className="lg:col-span-6 glass-panel rounded-2xl p-5 border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">Inspected Image</h4>
              <div className="flex items-center space-x-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
                {result.annotated_image_url && (
                  <button
                    onClick={() => setActiveImageView('annotated')}
                    className={`px-2.5 py-1 rounded font-medium transition ${
                      activeImageView === 'annotated'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    AI Detection Box
                  </button>
                )}
                <button
                  onClick={() => setActiveImageView('original')}
                  className={`px-2.5 py-1 rounded font-medium transition ${
                    activeImageView === 'original'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Raw Photo
                </button>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
              <img
                src={activeImageView === 'annotated' ? result.annotated_image_url : previewUrl || result.image_url}
                alt="Panel inspection preview"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Right Column: Problem Details, Loss & Action Plan (6 cols) */}
          <div className="lg:col-span-6 space-y-4">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="glass-panel p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block mb-1">Power Output Loss</span>
                <span className="text-lg font-bold font-mono text-amber-400">
                  {result.efficiency_loss}
                </span>
              </div>

              <div className="glass-panel p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block mb-1">Daily Estimated Loss</span>
                <span className="text-lg font-bold font-mono text-rose-400">
                  {result.financial_loss_inr}
                </span>
              </div>
            </div>

            {/* DIY Safety Badge */}
            <div>
              {result.can_diy ? (
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  ✅ Safe for DIY: You can easily clean this yourself at home
                </span>
              ) : (
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  ⚠️ Professional Repair Required: Do NOT touch with water!
                </span>
              )}
            </div>

            {/* Action Plan */}
            <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-amber-400">
                <Wrench className="w-4 h-4" />
                <h4 className="text-sm font-semibold text-white">What You Should Do (Action Steps):</h4>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
                {result.action_plan}
              </div>

              {/* Resolution Button */}
              <div className="pt-2 flex items-center gap-2">
                {result.status !== 'Resolved' && result.severity !== 'Safe' && (
                  <button
                    onClick={handleResolve}
                    disabled={resolving}
                    className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-500/20"
                  >
                    {resolving ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Mark as Cleaned / Fixed</span>
                  </button>
                )}

                {resolvedSuccess && (
                  <span className="text-xs font-medium text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Updated in Database
                  </span>
                )}

                <button
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                    setResult(null);
                  }}
                  className="py-2.5 px-3 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 transition border border-slate-700"
                >
                  New Check
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
