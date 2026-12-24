import React, { useState } from 'react';
import { FileDown, ArrowRight, ShieldCheck, RefreshCw, Cpu, CheckCircle2 } from 'lucide-react';
import { PIPELINE_STEPS, DIMENSION_META } from '../data/pipelineData';

const CORRECTION_MAP = [
  { defect: 'Sai chính tả / Chữ mờ', primary: 'OCR-guided Text Erasure + Render Font chuẩn', fallback: 'Inpaint vùng chữ → Human Review' },
  { defect: 'Thiếu nút CTA', primary: 'Deterministic CTA Overlay tại Safe Zone', fallback: 'AI Image Edit bổ sung CTA' },
  { defect: 'Logo sai / Biến dạng', primary: 'Xóa logo lỗi + Chèn file Logo gốc (SVG/PNG)', fallback: 'Chuyển Designer xử lý' },
  { defect: 'Sai màu thương hiệu', primary: 'Selective Color Grading / Color Edit', fallback: 'Img2Img giữ cấu trúc' },
  { defect: 'Sản phẩm biến dạng', primary: 'Masked Inpainting đúng vùng sản phẩm', fallback: 'Tạo lại ảnh / Human Review' },
  { defect: 'Bố cục / Sai tỷ lệ 1:1', primary: 'Outpainting mở rộng khung + Dời lớp chữ', fallback: 'Tạo lại ảnh theo bố cục mới' },
];

const BUILD_STEPS = [
  { num: 'Bước 1', title: 'Chuẩn hóa Dữ liệu & Brand Kit', desc: 'Chốt Brief, thông điệp, CTA, mã màu HEX, logo gốc và chuẩn tỷ lệ 1:1 làm căn cứ kiểm định.' },
  { num: 'Bước 2', title: 'Dựng luồng Tạo & Phân tích ảnh', desc: 'Nối mô hình tạo ảnh (V1) với lớp phân tích thực tế: OCR + Object Detection + đo màu ΔE + VLM.' },
  { num: 'Bước 3', title: 'Xây bộ Chấm điểm & Chẩn đoán', desc: 'Cài đặt thang 100 điểm, quy tắc Critical Override và xuất JSON lỗi kèm tọa độ vùng lỗi.' },
  { num: 'Bước 4', title: 'Lắp Tự sửa & Vòng lặp ≤ 3 lần', desc: 'Gắn công cụ sửa theo từng loại lỗi, bắt buộc Re-inspection và Rollback khi gặp Regression.' },
  { num: 'Bước 5', title: 'Kiểm thử 8 kịch bản & Hoàn thiện', desc: 'Kiểm thử ảnh sạch, lỗi chữ, CTA, màu, đa lỗi, Regression và quá 3 vòng để tối ưu độ ổn định.' },
];

export default function ArchitectureView({ onExportPdf }) {
  const [selectedStep, setSelectedStep] = useState(PIPELINE_STEPS[2]);

  return (
    <div className="space-y-6">
      {/* Top Banner + PDF Export Action */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 mb-2">
            Closed-Loop Quality Control Architecture
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold">
            Kiến trúc & Quy trình 6 bước Tự phát hiện — Tự sửa lỗi
          </h2>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Chọn từng bước bên dưới để xem chi tiết đầu vào, công nghệ AI áp dụng và đầu ra. Bạn có thể tải bản tài liệu quy trình dạng PDF để lưu trữ hoặc chia sẻ với đội ngũ.
          </p>
        </div>
        <button
          onClick={onExportPdf}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 hover:bg-blue-50 font-bold text-sm shadow-lg transition-all cursor-pointer"
        >
          <FileDown className="w-4 h-4 text-blue-600" />
          Tải tài liệu quy trình (.PDF)
        </button>
      </div>

      {/* Interactive 6-Step Flow Diagram */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-blue-600" />
          Sơ đồ vòng kín tương tác (Bấm vào từng khối để xem chi tiết)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
          {PIPELINE_STEPS.map((st) => {
            const active = selectedStep.step === st.step;
            return (
              <button
                key={st.step}
                onClick={() => setSelectedStep(st)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md -translate-y-0.5'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-blue-50 hover:border-blue-300'
                }`}
              >
                <div className={`text-[10px] font-bold uppercase ${active ? 'text-blue-200' : 'text-blue-600'}`}>
                  Bước {st.step} · {st.code}
                </div>
                <div className="text-xs font-bold mt-1 leading-snug">{st.title.replace(/^\d+\.\s/, '')}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Step Detail Box */}
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Vai trò & Đầu vào</div>
            <div className="font-bold text-slate-900 mt-1">{selectedStep.role}</div>
            <div className="text-slate-600 mt-1">
              <strong>Input:</strong> {selectedStep.input}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Công nghệ cốt lõi</div>
            <div className="mt-1 inline-flex items-center gap-1.5 font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
              <Cpu className="w-3.5 h-3.5" />
              {selectedStep.tech}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Đầu ra (Output)</div>
            <div className="mt-1 font-semibold text-emerald-700 flex items-start gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              {selectedStep.output}
            </div>
          </div>
        </div>
      </div>

      {/* Scoring & Targeted Correction Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Thang điểm 100 (6 tiêu chí) & Quy tắc quyết định</h3>
          <div className="space-y-2">
            {DIMENSION_META.map((d) => (
              <div key={d.key} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="font-medium text-slate-700">{d.label}</span>
                <span className="font-extrabold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {d.max} điểm
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <div><strong>≥ 90 điểm:</strong> APPROVED (Duyệt ngay) · <strong>75–89:</strong> Tự sửa · <strong>&lt; 75:</strong> FAIL</div>
            <div><strong>Critical Override:</strong> Sai tên thương hiệu, sai giá, logo méo nặng hoặc sản phẩm hỏng nặng → chặn ngay kể cả điểm cao.</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Ánh xạ: Lỗi nào → Sửa bằng cách nào?</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-bold">Loại lỗi</th>
                  <th className="py-2 px-2 font-bold">Sửa ưu tiên</th>
                  <th className="py-2 pl-2 font-bold">Dự phòng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CORRECTION_MAP.map((row) => (
                  <tr key={row.defect}>
                    <td className="py-2 pr-2 font-bold text-slate-800">{row.defect}</td>
                    <td className="py-2 px-2 text-blue-700 font-medium">{row.primary}</td>
                    <td className="py-2 pl-2 text-slate-500">{row.fallback}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5-Step Build Process + Safety Boundary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Quy trình 5 bước để xây dựng hệ thống hoàn chỉnh
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {BUILD_STEPS.map((b, i) => (
            <div key={b.num} className="relative p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-slate-900 text-white mb-2">
                {b.num}
              </span>
              <h4 className="text-xs font-bold text-slate-900">{b.title}</h4>
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{b.desc}</p>
              {i < BUILD_STEPS.length - 1 && (
                <ArrowRight className="w-4 h-4 text-slate-300 hidden md:block absolute -right-3.5 top-1/2 -translate-y-1/2 z-10" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
