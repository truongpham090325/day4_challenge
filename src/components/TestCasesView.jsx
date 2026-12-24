import React from 'react';
import { Play, CheckCircle2 } from 'lucide-react';
import { TEST_CASES } from '../data/pipelineData';

export default function TestCasesView({ onRunTestCase }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Bộ kịch bản kiểm thử chất lượng (TC01 – TC08)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chọn <strong>"Chạy thử"</strong> ở từng trường hợp để kiểm chứng khả năng phát hiện lỗi, tự tối ưu và kiểm tra lại của hệ thống.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full self-start">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đầy đủ nhánh PASS · FAIL · REGRESSION · HUMAN REVIEW
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="py-2.5 px-3 rounded-tl-xl font-bold w-20">Mã</th>
              <th className="py-2.5 px-3 font-bold w-44">Kịch bản</th>
              <th className="py-2.5 px-3 font-bold">Đầu vào kiểm thử</th>
              <th className="py-2.5 px-3 font-bold">Kỳ vọng hệ thống xử lý</th>
              <th className="py-2.5 px-3 rounded-tr-xl font-bold text-right w-32">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {TEST_CASES.map((tc, i) => (
              <tr key={tc.id} className={i % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                <td className="py-3 px-3 font-extrabold text-blue-700">{tc.id}</td>
                <td className="py-3 px-3 font-bold text-slate-900">{tc.name}</td>
                <td className="py-3 px-3 text-slate-600">{tc.input}</td>
                <td className="py-3 px-3 text-slate-700 font-medium">{tc.expected}</td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() => onRunTestCase(tc.scenarioId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-xs transition-all cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Chạy thử
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
