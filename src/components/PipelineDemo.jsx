import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Wrench,
  Code2,
  Sparkles,
  UserCheck,
  ArrowRight,
  Layers,
} from 'lucide-react';
import BobaJoyAdCanvas from './BobaJoyAdCanvas';
import { SCENARIOS, DIMENSION_META } from '../data/pipelineData';

const STAGE_LABELS = [
  { id: 1, label: '1. Brief' },
  { id: 2, label: '2. Tạo V1' },
  { id: 3, label: '3. AI Soi ảnh' },
  { id: 4, label: '4. Chấm điểm' },
  { id: 5, label: '5. Tự sửa lỗi' },
  { id: 6, label: '6. Tái kiểm định' },
];

export default function PipelineDemo({ brief, setBrief, selectedScenarioId, setSelectedScenarioId, autoRunTrigger }) {
  const scenario = SCENARIOS.find((s) => s.id === selectedScenarioId) || SCENARIOS[0];

  const [activeVersionIdx, setActiveVersionIdx] = useState(0);
  const [unlockedCount, setUnlockedCount] = useState(1);
  const [currentStage, setCurrentStage] = useState(4);
  const [isRunning, setIsRunning] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isCorrecting, setIsCorrecting] = useState(false);
  const [showBoxes, setShowBoxes] = useState(true);
  const [showJson, setShowJson] = useState(false);

  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    setActiveVersionIdx(0);
    setUnlockedCount(1);
    setCurrentStage(4);
    setIsRunning(false);
    setIsScanning(false);
    setIsCorrecting(false);
  }, [selectedScenarioId]);

  useEffect(() => {
    if (autoRunTrigger > 0) {
      runFullPipeline();
    }
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunTrigger]);

  const schedule = (fn, delay) => {
    const id = setTimeout(fn, delay);
    timersRef.current.push(id);
  };

  const runFullPipeline = () => {
    clearTimers();
    setIsRunning(true);
    setActiveVersionIdx(0);
    setUnlockedCount(1);
    setCurrentStage(1);
    setIsScanning(false);
    setIsCorrecting(false);

    let t = 450;
    // Stage 2: Generate V1
    schedule(() => setCurrentStage(2), t);
    t += 550;
    // Stage 3: AI Inspect V1
    schedule(() => {
      setCurrentStage(3);
      setIsScanning(true);
    }, t);
    t += 1200;
    // Stage 4: Score & Decide V1
    schedule(() => {
      setIsScanning(false);
      setCurrentStage(4);
    }, t);

    // If clean pass (only 1 version)
    if (scenario.versions.length === 1) {
      t += 650;
      schedule(() => {
        setCurrentStage(6);
        setIsRunning(false);
      }, t);
      return;
    }

    // Loop through correction versions
    for (let vIdx = 1; vIdx < scenario.versions.length; vIdx++) {
      t += 900;
      // Stage 5: Self-Correction
      schedule(() => {
        setCurrentStage(5);
        setIsCorrecting(true);
      }, t);
      t += 1200;
      // Show corrected version + Stage 6 Re-inspect
      schedule(() => {
        setIsCorrecting(false);
        setUnlockedCount(vIdx + 1);
        setActiveVersionIdx(vIdx);
        setCurrentStage(6);
        setIsScanning(true);
      }, t);
      t += 1100;
      schedule(() => {
        setIsScanning(false);
        if (vIdx === scenario.versions.length - 1) {
          setIsRunning(false);
        }
      }, t);
    }
  };

  const handleReset = () => {
    clearTimers();
    setActiveVersionIdx(0);
    setUnlockedCount(1);
    setCurrentStage(4);
    setIsRunning(false);
    setIsScanning(false);
    setIsCorrecting(false);
  };

  const currentVersion = scenario.versions[activeVersionIdx] || scenario.versions[0];
  const initialVersion = scenario.versions[0];
  const scoreDelta = currentVersion.score - initialVersion.score;

  const statusStyle = (status) => {
    if (status === 'APPROVED') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (status === 'NEEDS IMPROVEMENT') return 'bg-amber-100 text-amber-800 border-amber-300';
    if (status === 'REGRESSION') return 'bg-rose-100 text-rose-800 border-rose-300';
    if (status === 'NEEDS HUMAN REVIEW') return 'bg-purple-100 text-purple-800 border-purple-300';
    return 'bg-red-100 text-red-800 border-red-300';
  };

  const scoreRingColor = (score, critical) => {
    if (critical || score < 75) return 'text-red-600 border-red-500 bg-red-50';
    if (score < 90) return 'text-amber-600 border-amber-500 bg-amber-50';
    return 'text-emerald-600 border-emerald-500 bg-emerald-50';
  };

  const jsonPayload = {
    scenario_id: scenario.id,
    version: currentVersion.version,
    overall_score: currentVersion.score,
    confidence_score: currentVersion.confidence,
    status: currentVersion.status,
    critical_override: currentVersion.criticalOverride,
    dimension_scores: currentVersion.scores,
    defects: currentVersion.defects.map((d) => ({
      id: d.id,
      category: d.category,
      severity: d.severity,
      resolved: d.resolved,
      strategy: d.strategy,
      actual: d.actual,
      expected: d.expected,
    })),
  };

  return (
    <div className="space-y-5">
      {/* Live 6-Step Progress Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {STAGE_LABELS.map((st, idx) => {
            const isActive = currentStage === st.id;
            const isDone = currentStage > st.id;
            return (
              <React.Fragment key={st.id}>
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm scale-[1.02]'
                      : isDone
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="w-2 h-2 rounded-full bg-current" />}
                  <span>{st.label}</span>
                </div>
                {idx < STAGE_LABELS.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 hidden md:block" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main 3-Column Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Scenario Picker & Editable Brief (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                Tình huống kiểm định mẫu
              </h2>
            </div>
            <div className="space-y-2">
              {SCENARIOS.map((sc) => {
                const active = sc.id === scenario.id;
                return (
                  <button
                    key={sc.id}
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-bold ${active ? 'text-blue-900' : 'text-slate-800'}`}>
                        {sc.shortTitle}
                      </span>
                    </div>
                    <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {sc.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Run / Reset Controls */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                onClick={runFullPipeline}
                disabled={isRunning}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {isRunning ? 'Đang xử lý...' : 'Chạy quy trình kiểm định'}
              </button>
              <button
                onClick={handleReset}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại bản gốc V1
              </button>
            </div>
          </div>

          {/* Editable Campaign Brief */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Thông tin chiến dịch (Brief)
            </h3>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">Thương hiệu</label>
              <input
                type="text"
                value={brief.brand}
                onChange={(e) => setBrief({ ...brief, brand: e.target.value })}
                className="mt-0.5 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">Sản phẩm</label>
              <input
                type="text"
                value={brief.product}
                onChange={(e) => setBrief({ ...brief, product: e.target.value })}
                className="mt-0.5 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">CTA bắt buộc</label>
              <input
                type="text"
                value={brief.cta}
                onChange={(e) => setBrief({ ...brief, cta: e.target.value })}
                className="mt-0.5 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="pt-1">
              <span className="text-[11px] font-semibold text-slate-600 block mb-1">Brand Colors</span>
              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: brief.colors.primary }} />
                  #3B2314
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: brief.colors.secondary }} />
                  #FAF3E8
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: brief.colors.accent }} />
                  #C68642
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: 1:1 Visual Creative & Before/After Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            {/* Version Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {scenario.versions.map((v, idx) => {
                  const isUnlocked = idx < unlockedCount;
                  const isSelected = idx === activeVersionIdx;
                  return (
                    <button
                      key={v.version}
                      onClick={() => {
                        if (!isUnlocked) setUnlockedCount(idx + 1);
                        setActiveVersionIdx(idx);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : isUnlocked
                          ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          : 'bg-white text-slate-400 border-dashed border-slate-300 hover:text-slate-600'
                      }`}
                    >
                      {v.version} ({v.score}đ)
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setShowBoxes(!showBoxes)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  showBoxes
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {showBoxes ? 'Hiện vùng lỗi' : 'Ẩn vùng lỗi'}
              </button>
            </div>

            {/* Interactive 1:1 Ad Canvas */}
            <BobaJoyAdCanvas
              brief={brief}
              visualState={currentVersion.visualState}
              defects={currentVersion.defects}
              showBoxes={showBoxes}
              isScanning={isScanning}
              isCorrecting={isCorrecting}
            />

            {/* Status Narrative Banner */}
            <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              <span className="font-bold text-slate-900">{currentVersion.label}: </span>
              {currentVersion.note}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI QA Scorecard & Defect Diagnosis (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Score Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center font-extrabold ${scoreRingColor(
                    currentVersion.score,
                    currentVersion.criticalOverride
                  )}`}
                >
                  <span className="text-2xl leading-none">{currentVersion.score}</span>
                  <span className="text-[10px] font-semibold opacity-75">/100</span>
                </div>
                <div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusStyle(
                      currentVersion.status
                    )}`}
                  >
                    {currentVersion.status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {currentVersion.status === 'NEEDS HUMAN REVIEW' && <UserCheck className="w-3.5 h-3.5" />}
                    {currentVersion.status}
                  </span>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                    <span>
                      Confidence: <strong className="text-slate-800">{Math.round(currentVersion.confidence * 100)}%</strong>
                    </span>
                    {activeVersionIdx > 0 && scoreDelta !== 0 && (
                      <span
                        className={`font-bold px-1.5 py-0.5 rounded ${
                          scoreDelta > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}đ so với V1
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {currentVersion.criticalOverride && (
              <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-800">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <strong>Critical Override kích hoạt:</strong> Phát hiện lỗi nghiêm trọng, chặn xuất bản bất kể điểm số học.
                </div>
              </div>
            )}

            {/* 6 Dimension Bars */}
            <div className="mt-4 space-y-2">
              {DIMENSION_META.map((dim) => {
                const val = currentVersion.scores[dim.key];
                const initVal = initialVersion.scores[dim.key];
                const diff = val - initVal;
                const pct = Math.round((val / dim.max) * 100);
                return (
                  <div key={dim.key}>
                    <div className="flex items-center justify-between text-[11px] mb-0.5">
                      <span className="font-medium text-slate-700">{dim.label}</span>
                      <span className="font-bold text-slate-900">
                        {val}/{dim.max}
                        {activeVersionIdx > 0 && diff !== 0 && (
                          <span className={`ml-1 ${diff > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            ({diff > 0 ? `+${diff}` : diff})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 85 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Defect Diagnosis & Correction Instructions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-600" />
                Chẩn đoán & Chỉ thị sửa ({currentVersion.defects.length})
              </h3>
              <button
                onClick={() => setShowJson(!showJson)}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                {showJson ? 'Ẩn JSON' : 'Xem JSON'}
              </button>
            </div>

            {showJson ? (
              <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-72 leading-relaxed">
                {JSON.stringify(jsonPayload, null, 2)}
              </pre>
            ) : currentVersion.defects.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                <Sparkles className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                <div className="text-xs font-bold text-emerald-800">Không phát hiện lỗi nào!</div>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Ảnh đạt chuẩn ngay từ đầu, không cần chạy vòng tự sửa.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {currentVersion.defects.map((d) => (
                  <div
                    key={d.id}
                    className={`p-3 rounded-xl border text-xs ${
                      d.resolved
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : d.severity === 'CRITICAL'
                        ? 'bg-red-50/70 border-red-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-slate-900">
                        {d.id} · {d.title}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          d.resolved
                            ? 'bg-emerald-600 text-white'
                            : d.severity === 'CRITICAL'
                            ? 'bg-red-600 text-white'
                            : 'bg-amber-600 text-white'
                        }`}
                      >
                        {d.resolved ? 'ĐÃ SỬA' : d.severity}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <div>
                        <strong className="text-slate-800">Thực tế:</strong> {d.actual}
                      </div>
                      <div>
                        <strong className="text-slate-800">Chiến lược:</strong>{' '}
                        <span className="font-semibold text-blue-700">{d.strategy}</span>
                      </div>
                      <div className="text-slate-700 italic">{d.instruction}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
