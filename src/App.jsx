import React, { useState } from 'react';
import {
  Sparkles,
  FileDown,
  Upload,
  LayoutDashboard,
  GitBranch,
  ClipboardCheck,
  CheckCircle2,
} from 'lucide-react';
import RealUploadStudio from './components/RealUploadStudio';
import PipelineDemo from './components/PipelineDemo';
import ArchitectureView from './components/ArchitectureView';
import TestCasesView from './components/TestCasesView';
import { DEFAULT_BRIEF, SCENARIOS } from './data/pipelineData';

export default function App() {
  const [activeTab, setActiveTab] = useState('studio');
  const [brief, setBrief] = useState(DEFAULT_BRIEF);
  const [selectedScenarioId, setSelectedScenarioId] = useState(SCENARIOS[0].id);
  const [autoRunTrigger, setAutoRunTrigger] = useState(0);
  const [pdfToast, setPdfToast] = useState(false);

  const handleExportPdf = () => {
    const link = document.createElement('a');
    link.href = '/Self_Correcting_Creative_Pipeline_System_Design.pdf';
    link.download = 'Self_Correcting_Creative_Pipeline_System_Design.pdf';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setPdfToast(true);
    setTimeout(() => setPdfToast(false), 3200);
  };

  const handleRunTestCase = (scenarioId) => {
    setSelectedScenarioId(scenarioId);
    setActiveTab('demo');
    setAutoRunTrigger((prev) => prev + 1);
  };

  const tabs = [
    { id: 'studio', label: 'Kiểm định Creative', icon: Upload, iconColor: 'text-blue-600' },
    { id: 'demo', label: 'Mô phỏng quy trình', icon: LayoutDashboard, iconColor: 'text-amber-600' },
    { id: 'architecture', label: 'Quy trình hệ thống', icon: GitBranch, iconColor: 'text-teal-600' },
    { id: 'tests', label: 'Bộ kiểm thử QA', icon: ClipboardCheck, iconColor: 'text-emerald-600' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                Self-Correcting Creative Pipeline
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Nền tảng AI Kiểm định & Tối ưu Hình ảnh Quảng cáo
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="hidden lg:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${tab.iconColor}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Prominent PDF Export Button */}
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>Tải tài liệu PDF</span>
          </button>
        </div>

        {/* Tablet/Mobile Nav Bar */}
        <div className="lg:hidden border-t border-slate-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                activeTab === tab.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'studio' && <RealUploadStudio brief={brief} />}
        {activeTab === 'demo' && (
          <PipelineDemo
            brief={brief}
            setBrief={setBrief}
            selectedScenarioId={selectedScenarioId}
            setSelectedScenarioId={setSelectedScenarioId}
            autoRunTrigger={autoRunTrigger}
          />
        )}
        {activeTab === 'architecture' && <ArchitectureView onExportPdf={handleExportPdf} />}
        {activeTab === 'tests' && <TestCasesView onRunTestCase={handleRunTestCase} />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong>Self-Correcting Creative Pipeline</strong> · Hệ thống kiểm soát chất lượng và tối ưu quảng cáo tự động
          </span>
          <button
            onClick={handleExportPdf}
            className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            Tải tài liệu quy trình (.PDF)
          </button>
        </div>
      </footer>

      {/* PDF Download Confirmation Toast */}
      {pdfToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Đang tải xuống tài liệu quy trình (.PDF)...
        </div>
      )}
    </div>
  );
}
