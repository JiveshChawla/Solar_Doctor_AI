import React, { useState } from 'react';
import Navbar from './components/Navbar';
import PowerForecastTab from './components/PowerForecastTab';
import ImageDefectTab from './components/ImageDefectTab';
import HistoryTab from './components/HistoryTab';
import DiscrepancyTab from './components/DiscrepancyTab';

export default function App() {
  const [activeTab, setActiveTab] = useState('forecast'); // 'forecast', 'defect', 'history', 'discrepancy'
  const [syncedForecastKw, setSyncedForecastKw] = useState(1150.0);

  const handleNavigateToDiscrepancy = (predictedKw) => {
    setSyncedForecastKw(predictedKw);
    setActiveTab('discrepancy');
  };

  const handleNavigateToDefect = () => {
    setActiveTab('defect');
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col font-sans">
      {/* Top Navigation */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'forecast' && (
          <PowerForecastTab onNavigateToDiscrepancy={handleNavigateToDiscrepancy} />
        )}

        {activeTab === 'defect' && (
          <ImageDefectTab />
        )}

        {activeTab === 'history' && (
          <HistoryTab />
        )}

        {activeTab === 'discrepancy' && (
          <DiscrepancyTab
            initialExpectedKw={syncedForecastKw}
            onNavigateToDefect={handleNavigateToDefect}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/60 py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <p>© 2026 SolarAI Monitor Platform • Enterprise Solar Health & Telemetry Analytics</p>
          <div className="flex items-center space-x-4">
            <span>Model 1: XGBoost Regressor</span>
            <span>•</span>
            <span>Model 2: Ultralytics YOLOv8</span>
            <span>•</span>
            <a href="/docs" target="_blank" rel="noreferrer" className="text-amber-400/80 hover:text-amber-300 underline">
              FastAPI Swagger Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
