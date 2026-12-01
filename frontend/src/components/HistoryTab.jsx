import React, { useState, useEffect } from 'react';
import { Database, CheckCircle, Clock, AlertTriangle, ShieldCheck, RefreshCw, Trash2, Download, Search, Check } from 'lucide-react';

export default function HistoryTab() {
  const [activeSubTab, setActiveSubTab] = useState('inspections'); // 'inspections' or 'forecasts'
  const [inspections, setInspections] = useState([]);
  const [forecasts, setForecasts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [resolvingId, setResolvingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [inspRes, foreRes, statRes] = await Promise.all([
        fetch('/api/v1/history/inspections'),
        fetch('/api/v1/history/forecasts'),
        fetch('/api/v1/stats'),
      ]);

      if (inspRes.ok) setInspections(await inspRes.json());
      if (foreRes.ok) setForecasts(await foreRes.json());
      if (statRes.ok) setStats(await statRes.json());
    } catch (err) {
      setError('Failed to fetch historical database records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleResolve = async (id) => {
    setResolvingId(id);
    try {
      const res = await fetch(`/api/v1/inspections/${id}/resolve`, {
        method: 'PATCH',
      });
      if (res.ok) {
        setInspections((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: 'Resolved' } : item))
        );
        // refresh stats
        fetch('/api/v1/stats').then((r) => r.json()).then(setStats).catch(() => {});
      }
    } catch {
      setError(`Failed to resolve inspection #${id}`);
    } finally {
      setResolvingId(null);
    }
  };

  const handleDeleteInspection = async (id) => {
    if (!confirm(`Delete inspection record #${id}?`)) return;
    try {
      const res = await fetch(`/api/v1/history/inspections/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setInspections((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      setError(`Failed to delete record #${id}`);
    }
  };

  const handleDeleteForecast = async (id) => {
    if (!confirm(`Delete forecast record #${id}?`)) return;
    try {
      const res = await fetch(`/api/v1/history/forecasts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setForecasts((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      setError(`Failed to delete forecast #${id}`);
    }
  };

  // Filtered inspections
  const filteredInspections = inspections.filter((item) => {
    const matchesStatus = filterStatus === 'ALL' || item.status === filterStatus;
    const matchesSearch =
      searchQuery === '' ||
      item.detected_defect.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.severity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.solution_sop.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const exportCSV = (data, filename) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map((obj) => Object.values(obj).map((v) => `"${v}"`).join(','));
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Database className="w-6 h-6 text-amber-400" />
            Plant Inspection Logs & Database History
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Persisted records in SQLite (`solar_monitoring.db`) with full audit trail and resolution workflows.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() =>
              exportCSV(
                activeSubTab === 'inspections' ? inspections : forecasts,
                `solar_${activeSubTab}_export.csv`
              )
            }
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-xs underline hover:text-rose-100">Dismiss</button>
        </div>
      )}

      {/* Summary Analytics Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-panel rounded-xl p-4 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Total Inspections</span>
            <span className="text-2xl font-extrabold text-white font-mono">{stats.total_inspections}</span>
          </div>

          <div className="glass-panel rounded-xl p-4 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Pending Action</span>
            <span className="text-2xl font-extrabold text-amber-400 font-mono">{stats.pending_issues}</span>
          </div>

          <div className="glass-panel rounded-xl p-4 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Resolved Issues</span>
            <span className="text-2xl font-extrabold text-emerald-400 font-mono">{stats.resolved_issues}</span>
          </div>

          <div className="glass-panel rounded-xl p-4 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Avg Power Forecast</span>
            <span className="text-2xl font-extrabold text-sky-400 font-mono">
              {stats.avg_predicted_kw.toFixed(1)} <span className="text-xs font-normal text-slate-400">kW</span>
            </span>
          </div>
        </div>
      )}

      {/* Sub Tabs: Inspections vs Forecasts */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('inspections')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeSubTab === 'inspections'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          📷 Defect Inspection Logs ({inspections.length})
        </button>
        <button
          onClick={() => setActiveSubTab('forecasts')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeSubTab === 'forecasts'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          ⚡ Power Forecast Logs ({forecasts.length})
        </button>
      </div>

      {/* SubTab 1: Defect Inspection Table */}
      {activeSubTab === 'inspections' && (
        <div className="space-y-4">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400 font-medium">Status Filter:</span>
              {['ALL', 'Pending Action', 'Resolved', 'Optimal'].map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                    filterStatus === st
                      ? 'bg-slate-700 text-white border-amber-500/40 font-semibold'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search defect, severity, SOP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-900/80 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Table */}
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4"># ID</th>
                    <th className="py-3 px-4">Preview</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Defect Classification</th>
                    <th className="py-3 px-4">Confidence</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Recommended SOP</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredInspections.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="py-8 text-center text-slate-500">
                        No inspection records found. Upload an image in Tab 2 to inspect!
                      </td>
                    </tr>
                  ) : (
                    filteredInspections.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-mono font-bold text-amber-400">#{row.id}</td>
                        <td className="py-3 px-4">
                          <a
                            href={row.annotated_image_url || row.image_url}
                            target="_blank"
                            rel="noreferrer"
                            className="block w-12 h-12 rounded-lg overflow-hidden bg-slate-950 border border-slate-800 hover:border-amber-500 transition"
                          >
                            <img
                              src={row.image_url}
                              alt="Thumbnail"
                              className="w-full h-full object-cover"
                            />
                          </a>
                        </td>
                        <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                          {row.timestamp ? new Date(row.timestamp).toLocaleString() : 'N/A'}
                        </td>
                        <td className="py-3 px-4 font-semibold text-white">
                          {row.detected_defect}
                        </td>
                        <td className="py-3 px-4 font-mono">{row.confidence_pct}%</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              row.severity === 'None'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : row.severity === 'Low'
                                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                : row.severity === 'Medium'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}
                          >
                            {row.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                              row.status === 'Resolved'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-semibold'
                                : row.status === 'Optimal'
                                ? 'bg-slate-800 text-slate-300 border-slate-700'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate text-slate-300 font-mono text-[11px]" title={row.solution_sop}>
                          {row.solution_sop}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                          {row.status === 'Pending Action' && (
                            <button
                              onClick={() => handleResolve(row.id)}
                              disabled={resolvingId === row.id}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition inline-flex items-center gap-1 cursor-pointer"
                              title="Mark issue resolved"
                            >
                              <Check className="w-3 h-3" />
                              Resolve
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteInspection(row.id)}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition inline-block cursor-pointer"
                            title="Delete log entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SubTab 2: Forecast History Table */}
      {activeSubTab === 'forecasts' && (
        <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4"># ID</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Irradiance (kW/m²)</th>
                  <th className="py-3 px-4">Ambient Temp</th>
                  <th className="py-3 px-4">Module Temp</th>
                  <th className="py-3 px-4">Time (Hr / Day)</th>
                  <th className="py-3 px-4">Predicted Output</th>
                  <th className="py-3 px-4">Operator Notes</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {forecasts.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-8 text-center text-slate-500">
                      No forecast logs recorded yet. Run a prediction in Tab 1!
                    </td>
                  </tr>
                ) : (
                  forecasts.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-amber-400">#{row.id}</td>
                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {row.timestamp ? new Date(row.timestamp).toLocaleString() : 'N/A'}
                      </td>
                      <td className="py-3 px-4 font-mono text-amber-300 font-semibold">{row.irradiance} kW/m²</td>
                      <td className="py-3 px-4 font-mono text-sky-400">{row.ambient_temp}°C</td>
                      <td className="py-3 px-4 font-mono text-orange-400">{row.module_temp}°C</td>
                      <td className="py-3 px-4 font-mono text-slate-300">
                        {row.hour}:00 (Day {row.day})
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400 text-sm">
                        {row.predicted_kw} kW
                      </td>
                      <td className="py-3 px-4 text-slate-400 max-w-xs truncate">{row.notes || '—'}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDeleteForecast(row.id)}
                          className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition inline-block cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
