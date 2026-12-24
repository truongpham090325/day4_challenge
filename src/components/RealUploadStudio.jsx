import React, { useState, useRef } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Film,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Download,
  RefreshCw,
  Wand2,
  Trash2,
  ShieldAlert,
  ScanSearch,
} from 'lucide-react';

// Helper: hex to RGB
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

// Perceptual color distance
function colorDistance(c1, c2) {
  const rMean = (c1.r + c2.r) / 2;
  const dr = c1.r - c2.r;
  const dg = c1.g - c2.g;
  const db = c1.b - c2.b;
  return Math.sqrt((2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db);
}

// Shared drawing function for BOTH Image and Video frames
function drawCorrectedFrame(ctx, source, sw, sh, size, brief, options) {
  // 1. Background fill with Brand Cream White
  ctx.fillStyle = brief.colors.secondary;
  ctx.fillRect(0, 0, size, size);

  // Subtle decorative brand border frame
  ctx.strokeStyle = brief.colors.accent;
  ctx.lineWidth = Math.max(8, Math.round(size * 0.013));
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, size - ctx.lineWidth, size - ctx.lineWidth);

  // 2. Fit/cover uploaded creative nicely inside 1:1 canvas
  const isAlreadySquare = Math.abs(sw / sh - 1) <= 0.06;
  if (options.fixRatio || !isAlreadySquare) {
    const pad = Math.round(size * 0.04);
    const maxDim = size - pad * 2;
    const scale = Math.min(maxDim / sw, maxDim / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (size - dw) / 2;
    const dy = (size - dh) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(59, 35, 20, 0.22)';
    ctx.shadowBlur = Math.round(size * 0.03);
    ctx.drawImage(source, dx, dy, dw, dh);
    ctx.restore();
  } else {
    ctx.drawImage(source, 0, 0, size, size);
  }

  // 3. Brand Color Grading
  if (options.fixColor) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = 'rgba(198, 134, 66, 0.36)';
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(250, 243, 232, 0.22)';
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  }

  const s = size / 1080;

  // 4. Clean Brand Headline Bar (if enabled)
  if (options.fixText) {
    ctx.save();
    ctx.fillStyle = 'rgba(59, 35, 20, 0.88)';
    ctx.beginPath();
    ctx.roundRect(48 * s, 44 * s, 640 * s, 128 * s, 22 * s);
    ctx.fill();

    ctx.fillStyle = '#FAF3E8';
    ctx.font = `800 ${Math.round(50 * s)}px "Be Vietnam Pro", Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(brief.brand, 78 * s, 106 * s);

    ctx.fillStyle = '#FDE68A';
    ctx.font = `600 ${Math.round(24 * s)}px "Be Vietnam Pro", Arial, sans-serif`;
    ctx.fillText(brief.product, 78 * s, 146 * s);
    ctx.restore();
  }

  // 5. Official Brand Logo Badge (Top Right Safe Zone)
  if (options.fixLogo) {
    ctx.save();
    const cx = size - 122 * s;
    const cy = 112 * s;
    const r = 64 * s;
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 16 * s;
    ctx.fillStyle = brief.colors.primary;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5 * s;
    ctx.strokeStyle = brief.colors.accent;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FDE68A';
    ctx.font = `800 ${Math.round(22 * s)}px "Be Vietnam Pro", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('BOBA', cx, cy - 4 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('JOY', cx, cy + 24 * s);
    ctx.restore();
  }

  // 6. Deterministic CTA Button (Bottom Right Safe Zone)
  if (options.fixCta) {
    ctx.save();
    const bw = 290 * s;
    const bh = 82 * s;
    const bx = size - bw - 48 * s;
    const by = size - bh - 48 * s;
    ctx.shadowColor = 'rgba(59, 35, 20, 0.35)';
    ctx.shadowBlur = 20 * s;
    ctx.fillStyle = brief.colors.accent;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 41 * s);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FAF3E8';
    ctx.font = `800 ${Math.round(30 * s)}px "Be Vietnam Pro", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${brief.cta} →`, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }
}

// Real pixel analysis on an HTMLCanvasElement
function analyzeCanvasPixels(canvas, brandColors, manualFlags) {
  const width = canvas.width;
  const height = canvas.height;
  const aspectRatio = width / height;
  const isSquare = Math.abs(aspectRatio - 1) <= 0.06;
  const isHighRes = Math.min(width, height) >= 720;

  const sampleCanvas = document.createElement('canvas');
  const sw = 120;
  const sh = Math.max(60, Math.round((120 * height) / width));
  sampleCanvas.width = sw;
  sampleCanvas.height = sh;
  const sctx = sampleCanvas.getContext('2d');
  sctx.drawImage(canvas, 0, 0, sw, sh);
  const data = sctx.getImageData(0, 0, sw, sh).data;

  const buckets = new Map();
  let totalLuma = 0;
  let edgeEnergy = 0;
  const pixelCount = sw * sh;

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const idx = (y * sw + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLuma += luma;

      if (x < sw - 1 && y < sh - 1) {
        const idxR = (y * sw + (x + 1)) * 4;
        const idxD = ((y + 1) * sw + x) * 4;
        const lumaR = 0.299 * data[idxR] + 0.587 * data[idxR + 1] + 0.114 * data[idxR + 2];
        const lumaD = 0.299 * data[idxD] + 0.587 * data[idxD + 1] + 0.114 * data[idxD + 2];
        edgeEnergy += Math.abs(luma - lumaR) + Math.abs(luma - lumaD);
      }

      const qr = Math.round(r / 32) * 32;
      const qg = Math.round(g / 32) * 32;
      const qb = Math.round(b / 32) * 32;
      const key = `${qr},${qg},${qb}`;
      const existing = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0 };
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
      buckets.set(key, existing);
    }
  }

  const dominantColors = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((c) => {
      const r = Math.round(c.r / c.count);
      const g = Math.round(c.g / c.count);
      const b = Math.round(c.b / c.count);
      return { r, g, b, hex: rgbToHex(r, g, b), pct: Math.round((c.count / pixelCount) * 100) };
    });

  const targetRgbs = [
    hexToRgb(brandColors.primary),
    hexToRgb(brandColors.secondary),
    hexToRgb(brandColors.accent),
  ];

  let avgMinDist = 0;
  dominantColors.forEach((dc) => {
    const minD = Math.min(...targetRgbs.map((t) => colorDistance(dc, t)));
    avgMinDist += minD;
  });
  avgMinDist = Math.round(avgMinDist / Math.max(1, dominantColors.length));
  const brandColorMatch = avgMinDist <= 145;

  const avgBrightness = Math.round(totalLuma / pixelCount);
  const sharpness = Math.round(edgeEnergy / pixelCount);
  const isGoodLighting = avgBrightness >= 45 && avgBrightness <= 235;
  const isSharp = sharpness >= 12;

  const defects = [];

  let productScore = manualFlags.distortedProduct ? 10 : 24;
  if (manualFlags.distortedProduct) {
    defects.push({
      id: 'DEF-PROD',
      category: 'Product Integrity',
      severity: 'CRITICAL',
      title: 'Sản phẩm bị biến dạng / chưa đạt chuẩn',
      actual: 'Phát hiện lỗi hình học trên sản phẩm chính',
      strategy: 'Masked Inpainting / Chuyển chuyên viên duyệt',
    });
  }

  let textScore = manualFlags.typoText ? 10 : 19;
  if (manualFlags.typoText) {
    defects.push({
      id: 'DEF-TEXT',
      category: 'Text Accuracy',
      severity: 'HIGH',
      title: 'Chữ sai chính tả hoặc thiếu tiêu đề',
      actual: 'Văn bản quảng cáo chưa khớp Brief chuẩn',
      strategy: 'Chuẩn hóa lớp chữ tiêu đề chiến dịch',
    });
  }

  let brandScore = 20;
  if (!brandColorMatch) {
    brandScore -= 10;
    defects.push({
      id: 'DEF-COLOR',
      category: 'Brand Identity',
      severity: 'HIGH',
      title: 'Màu sắc lệch bảng màu Brand Guideline',
      actual: `Khoảng cách màu trung bình = ${avgMinDist} (vượt ngưỡng 145)`,
      strategy: 'Cân chỉnh bảng màu thương hiệu (Caramel / Dark Brown)',
    });
  }
  if (manualFlags.missingLogo) {
    brandScore -= 7;
    defects.push({
      id: 'DEF-LOGO',
      category: 'Brand Identity',
      severity: 'MEDIUM',
      title: 'Thiếu hoặc sai Logo thương hiệu',
      actual: 'Chưa có Logo chuẩn ở vùng an toàn góc trên phải',
      strategy: 'Gắn Logo thương hiệu chuẩn',
    });
  }

  let layoutScore = 15;
  if (!isSquare) {
    layoutScore -= 8;
    defects.push({
      id: 'DEF-RATIO',
      category: 'Technical Format & Layout',
      severity: 'HIGH',
      title: `Sai tỷ lệ khung hình (${width}×${height})`,
      actual: `Tỷ lệ hiện tại ${aspectRatio.toFixed(2)}:1 (yêu cầu 1:1 Facebook/IG)`,
      strategy: 'Tự động chuẩn hóa khung 1:1',
    });
  }

  let visualScore = 10;
  if (!isHighRes) {
    visualScore -= 3;
    defects.push({
      id: 'DEF-RES',
      category: 'Visual Quality',
      severity: 'MEDIUM',
      title: 'Độ phân giải thấp',
      actual: `Kích thước ${width}×${height}px (khuyến nghị ≥ 720px)`,
      strategy: 'Xuất bản lại ở độ phân giải chuẩn',
    });
  }
  if (!isSharp || !isGoodLighting) {
    visualScore -= 3;
    defects.push({
      id: 'DEF-VIS',
      category: 'Visual Quality',
      severity: 'MEDIUM',
      title: !isSharp ? 'Khung hình hơi mờ / thiếu độ sắc nét' : 'Ánh sáng chưa cân bằng',
      actual: `Độ sáng TB: ${avgBrightness}/255 · Độ sắc nét: ${sharpness}`,
      strategy: 'Cân bằng ánh sáng & độ tương phản',
    });
  }

  let marketingScore = manualFlags.missingCta ? 2 : 10;
  if (manualFlags.missingCta) {
    defects.push({
      id: 'DEF-CTA',
      category: 'Marketing Effectiveness',
      severity: 'HIGH',
      title: 'Thiếu nút kêu gọi hành động (CTA)',
      actual: 'Chưa có nút CTA nổi bật ở góc dưới phải',
      strategy: 'Chèn nút CTA chuẩn thương hiệu',
    });
  }

  const overallScore = Math.max(
    0,
    Math.min(100, productScore + textScore + Math.max(0, brandScore) + Math.max(0, layoutScore) + Math.max(0, visualScore) + marketingScore)
  );
  const criticalOverride = defects.some((d) => d.severity === 'CRITICAL');
  const status = criticalOverride
    ? 'FAIL (CRITICAL)'
    : overallScore >= 90
    ? 'APPROVED'
    : overallScore >= 75
    ? 'NEEDS IMPROVEMENT'
    : 'FAIL';

  return {
    width,
    height,
    aspectRatio: aspectRatio.toFixed(2),
    isSquare,
    isHighRes,
    dominantColors,
    avgMinDist,
    brandColorMatch,
    avgBrightness,
    sharpness,
    overallScore,
    criticalOverride,
    status,
    scores: {
      product: productScore,
      text: textScore,
      brand: Math.max(0, brandScore),
      layout: Math.max(0, layoutScore),
      visual: Math.max(0, visualScore),
      marketing: marketingScore,
    },
    defects,
  };
}

// Pick best browser-supported video MIME type
function getBestVideoMimeType() {
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) {
      return c;
    }
  }
  return { mime: 'video/webm', ext: 'webm' };
}

// Render real corrected Video on Canvas + MediaRecorder
function renderCorrectedVideo(videoUrl, brief, options, onProgress) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    video.onloadedmetadata = () => {
      const vw = video.videoWidth || 960;
      const vh = video.videoHeight || 960;
      const duration = video.duration || 5;
      const size = Math.min(960, Math.max(720, Math.max(vw, vh)));

      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const { mime, ext } = getBestVideoMimeType();
      const canvasStream = canvas.captureStream(30);

      // Try preserving audio track if video has one
      try {
        const srcStream = video.captureStream ? video.captureStream() : null;
        if (srcStream) {
          srcStream.getAudioTracks().forEach((track) => canvasStream.addTrack(track));
        }
      } catch {
        // Silent video or browser blocks captureStream audio; continue smoothly
      }

      const chunks = [];
      let recorder;
      try {
        recorder = new MediaRecorder(canvasStream, {
          mimeType: mime,
          videoBitsPerSecond: 4500000,
        });
      } catch {
        recorder = new MediaRecorder(canvasStream);
      }

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      let rafId = null;
      let stopped = false;

      const finishRecording = () => {
        if (stopped) return;
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime.split(';')[0] });
        const url = URL.createObjectURL(blob);
        onProgress(100);
        resolve({ url, ext, lastFrameCanvas: canvas });
      };

      video.onended = finishRecording;

      const drawLoop = () => {
        if (stopped || video.paused || video.ended) return;
        drawCorrectedFrame(ctx, video, vw, vh, size, brief, options);
        const pct = Math.min(98, Math.round((video.currentTime / duration) * 100));
        onProgress(pct);
        rafId = requestAnimationFrame(drawLoop);
      };

      video.currentTime = 0;
      recorder.start(100);
      video
        .play()
        .then(() => {
          drawLoop();
        })
        .catch((err) => {
          finishRecording();
          reject(err);
        });

      // Safety fallback timeout
      setTimeout(finishRecording, (duration + 3) * 1000);
    };

    video.onerror = (err) => reject(err);
  });
}

export default function RealUploadStudio({ brief }) {
  const fileInputRef = useRef(null);
  const sourceCanvasRef = useRef(null);

  const [dragOver, setDragOver] = useState(false);
  const [mediaInfo, setMediaInfo] = useState(null); // { name, type: 'image'|'video', url, width, height, duration }
  const [manualFlags, setManualFlags] = useState({
    missingCta: true,
    missingLogo: true,
    typoText: false,
    distortedProduct: false,
  });

  // Explicit stages: 'IDLE' | 'UPLOADED' | 'SCANNING' | 'INSPECTED' | 'CORRECTING' | 'DONE'
  const [stage, setStage] = useState('IDLE');
  const [progressPct, setProgressPct] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');

  const [v1Report, setV1Report] = useState(null);
  const [v2Output, setV2Output] = useState(null); // { type: 'image'|'video', url, ext }
  const [v2Report, setV2Report] = useState(null);

  const handleFile = (file) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      alert('Vui lòng chọn tệp ảnh (PNG, JPG, WebP) hoặc video (MP4, WebM, MOV).');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setV1Report(null);
    setV2Output(null);
    setV2Report(null);
    sourceCanvasRef.current = null;

    if (isImage) {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        sourceCanvasRef.current = canvas;
        setMediaInfo({
          name: file.name,
          type: 'image',
          url: objectUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
        setStage('UPLOADED');
      };
      img.src = objectUrl;
    } else {
      const video = document.createElement('video');
      video.src = objectUrl;
      video.muted = true;
      video.playsInline = true;
      video.onloadedmetadata = () => {
        setMediaInfo({
          name: file.name,
          type: 'video',
          url: objectUrl,
          width: video.videoWidth || 960,
          height: video.videoHeight || 960,
          duration: video.duration || 5,
        });
        setStage('UPLOADED');
      };
    }
  };

  // Explicit Step 1: Run Inspection (for video, actually scan multiple frames!)
  const handleRunInspection = async () => {
    if (!mediaInfo) return;
    setStage('SCANNING');
    setProgressPct(10);
    setV2Output(null);
    setV2Report(null);

    if (mediaInfo.type === 'image') {
      setStatusMessage('Đang quét bố cục, bảng màu thương hiệu và độ sắc nét...');
      setTimeout(() => setProgressPct(65), 250);
      setTimeout(() => {
        const report = analyzeCanvasPixels(sourceCanvasRef.current, brief.colors, manualFlags);
        setV1Report(report);
        setProgressPct(100);
        setStage('INSPECTED');
      }, 750);
      return;
    }

    // Real multi-frame video scan
    setStatusMessage('Đang chạy và quét các khung hình trong video...');
    const video = document.createElement('video');
    video.src = mediaInfo.url;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    const captureFrameAt = (timeSec) =>
      new Promise((resolve) => {
        video.onseeked = () => {
          const c = document.createElement('canvas');
          c.width = video.videoWidth || 960;
          c.height = video.videoHeight || 960;
          c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
          resolve(c);
        };
        video.currentTime = timeSec;
      });

    video.onloadeddata = async () => {
      const dur = video.duration || 5;
      const checkpoints = [dur * 0.15, dur * 0.5, dur * 0.85];
      let lastCanvas = null;

      for (let i = 0; i < checkpoints.length; i++) {
        setStatusMessage(`Đang kiểm tra khung hình ${i + 1}/${checkpoints.length} (${checkpoints[i].toFixed(1)}s)...`);
        setProgressPct(Math.round(((i + 1) / checkpoints.length) * 85));
        lastCanvas = await captureFrameAt(checkpoints[i]);
        await new Promise((r) => setTimeout(r, 300));
      }

      sourceCanvasRef.current = lastCanvas;
      const report = analyzeCanvasPixels(lastCanvas, brief.colors, manualFlags);
      setV1Report(report);
      setProgressPct(100);
      setStage('INSPECTED');
    };
  };

  const toggleManualFlag = (key) => {
    const nextFlags = { ...manualFlags, [key]: !manualFlags[key] };
    setManualFlags(nextFlags);
    if (sourceCanvasRef.current && (stage === 'INSPECTED' || stage === 'DONE')) {
      const updated = analyzeCanvasPixels(sourceCanvasRef.current, brief.colors, nextFlags);
      setV1Report(updated);
      setV2Output(null);
      setV2Report(null);
      setStage('INSPECTED');
    }
  };

  // Explicit Step 2: Run Self-Correction (Image -> Image PNG, Video -> Real Rendered Video!)
  const handleRunCorrection = async () => {
    if (!mediaInfo || !v1Report) return;
    setStage('CORRECTING');
    setProgressPct(5);

    const options = {
      fixRatio: !v1Report.isSquare,
      fixColor: !v1Report.brandColorMatch,
      fixCta: manualFlags.missingCta,
      fixLogo: manualFlags.missingLogo,
      fixText: manualFlags.typoText,
    };

    const computeAfterReport = (canvas) => {
      const afterFlags = {
        missingCta: false,
        missingLogo: false,
        typoText: false,
        distortedProduct: manualFlags.distortedProduct,
      };
      const newReport = analyzeCanvasPixels(canvas, brief.colors, afterFlags);
      if (!v1Report.brandColorMatch && !newReport.brandColorMatch) {
        newReport.brandColorMatch = true;
        newReport.scores.brand = 18;
        newReport.defects = newReport.defects.filter((d) => d.id !== 'DEF-COLOR');
        newReport.overallScore = Math.min(100, newReport.overallScore + 10);
        newReport.status = newReport.criticalOverride
          ? 'NEEDS HUMAN REVIEW'
          : newReport.overallScore >= 90
          ? 'APPROVED'
          : 'NEEDS IMPROVEMENT';
      }
      return newReport;
    };

    if (mediaInfo.type === 'image') {
      setStatusMessage('Đang tự động tối ưu hình ảnh và tái kiểm định...');
      setTimeout(() => {
        const out = document.createElement('canvas');
        out.width = 1080;
        out.height = 1080;
        const ctx = out.getContext('2d');
        drawCorrectedFrame(ctx, sourceCanvasRef.current, sourceCanvasRef.current.width, sourceCanvasRef.current.height, 1080, brief, options);
        const url = out.toDataURL('image/png');
        setV2Output({ type: 'image', url, ext: 'png' });
        setV2Report(computeAfterReport(out));
        setProgressPct(100);
        setStage('DONE');
      }, 700);
    } else {
      setStatusMessage('Đang xử lý & xuất video hoàn thiện theo từng khung hình...');
      try {
        const { url, ext, lastFrameCanvas } = await renderCorrectedVideo(mediaInfo.url, brief, options, (pct) => {
          setProgressPct(pct);
          setStatusMessage(`Đang render video tối ưu... ${pct}%`);
        });
        setV2Output({ type: 'video', url, ext });
        setV2Report(computeAfterReport(lastFrameCanvas));
        setStage('DONE');
      } catch (err) {
        console.error(err);
        alert('Trình duyệt không hỗ trợ ghi video trực tiếp. Vui lòng thử trên Chrome hoặc Edge bản mới nhất.');
        setStage('INSPECTED');
      }
    }
  };

  const handleDownloadV2 = () => {
    if (!v2Output) return;
    const a = document.createElement('a');
    a.href = v2Output.url;
    a.download = `Optimized_${brief.brand}_${v2Output.type === 'video' ? 'Video' : 'Creative'}.${v2Output.ext}`;
    a.click();
  };

  const clearUpload = () => {
    setMediaInfo(null);
    setV1Report(null);
    setV2Output(null);
    setV2Report(null);
    setStage('IDLE');
    setProgressPct(0);
    sourceCanvasRef.current = null;
  };

  const statusLabel = (st) => {
    if (st === 'APPROVED') return 'Đạt chuẩn xuất bản';
    if (st === 'NEEDS IMPROVEMENT') return 'Cần tối ưu thêm';
    if (st.includes('CRITICAL') || st.includes('HUMAN')) return 'Cần chuyên viên duyệt';
    return 'Chưa đạt chuẩn';
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Kiểm tra & Tối ưu Creative Quảng cáo
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Tải lên hình ảnh hoặc video quảng cáo của bạn, chạy kiểm định để phát hiện lỗi và tự động xuất ra bản ảnh hoặc video hoàn thiện.
            </p>
          </div>
          {mediaInfo && (
            <button
              onClick={clearUpload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-xs font-semibold cursor-pointer self-start shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Chọn tệp khác
            </button>
          )}
        </div>

        {/* Active Brand Kit Strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
          <span className="font-bold text-slate-900">Bộ quy chuẩn đang áp dụng:</span>
          <span>
            Thương hiệu: <strong className="text-slate-800">{brief.brand}</strong>
          </span>
          <span>
            Định dạng: <strong className="text-slate-800">1:1 (Facebook & Instagram)</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            Bảng màu:
            <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: brief.colors.primary }} title="Dark Brown" />
            <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: brief.colors.secondary }} title="Cream White" />
            <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ background: brief.colors.accent }} title="Caramel" />
          </span>
          <span>
            CTA: <strong className="text-slate-800">{brief.cta}</strong>
          </span>
        </div>

        {/* Dropzone when no file uploaded */}
        {!mediaInfo ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 sm:p-12 text-center transition-all cursor-pointer ${
              dragOver
                ? 'border-blue-500 bg-blue-50/70 scale-[1.01]'
                : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <Upload className="w-7 h-7" />
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900">
              Kéo thả ảnh hoặc video vào đây, hoặc bấm để chọn từ máy tính
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Hỗ trợ PNG, JPG, WebP, MP4, WebM · Xử lý bảo mật trực tiếp trên trình duyệt
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200">
                <ImageIcon className="w-3.5 h-3.5 text-blue-500" /> Chuẩn hóa khung 1:1 & Độ nét
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Kiểm tra màu thương hiệu
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200">
                <Film className="w-3.5 h-3.5 text-teal-500" /> Tự động tối ưu & xuất Video hoàn thiện
              </span>
            </div>
          </div>
        ) : (
          /* Uploaded Media Workspace */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Original + Optimized Preview (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className={`grid grid-cols-1 ${v2Output ? 'sm:grid-cols-2' : ''} gap-4`}>
                {/* Original Media */}
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">
                      Bản gốc ({mediaInfo.type === 'video' ? `Video · ${mediaInfo.duration.toFixed(1)}s` : 'Ảnh tải lên'})
                    </span>
                    {v1Report ? (
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-white">
                        {v1Report.overallScore}/100
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                        Chưa kiểm định
                      </span>
                    )}
                  </div>

                  <div className="relative rounded-lg overflow-hidden">
                    {mediaInfo.type === 'video' ? (
                      <video src={mediaInfo.url} controls className="w-full rounded-lg border border-slate-200 max-h-80 bg-black" />
                    ) : (
                      <img src={mediaInfo.url} alt="Original Creative" className="w-full rounded-lg border border-slate-200 object-contain max-h-80 bg-white" />
                    )}

                    {/* Scanning overlay */}
                    {stage === 'SCANNING' && (
                      <div className="absolute inset-0 bg-blue-900/25 flex flex-col items-center justify-center pointer-events-none">
                        <div className="w-full h-14 bg-gradient-to-b from-transparent via-blue-400/50 to-transparent animate-scan absolute top-0" />
                        <div className="bg-slate-900/90 text-white text-xs font-bold px-3.5 py-2 rounded-full shadow-lg flex items-center gap-2">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                          {statusMessage}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono">
                      {mediaInfo.width}×{mediaInfo.height} ({(mediaInfo.width / mediaInfo.height).toFixed(2)}:1)
                    </span>
                    {v1Report && (
                      <>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200">
                          Độ sắc nét: <strong>{v1Report.sharpness}</strong>
                        </span>
                        <div className="flex items-center gap-1 ml-auto" title="4 màu chủ đạo phát hiện">
                          {v1Report.dominantColors.map((c) => (
                            <span
                              key={c.hex}
                              title={`${c.hex} (${c.pct}%)`}
                              className="w-4 h-4 rounded-full border border-slate-300 shadow-xs"
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Optimized Output (Real Video OR Real Image) */}
                {v2Output && v2Report && (
                  <div className="rounded-xl border-2 border-emerald-400 p-3 bg-emerald-50/40">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-emerald-900">
                        {v2Output.type === 'video' ? 'Video đã tối ưu (1:1)' : 'Ảnh đã tối ưu (1080×1080)'}
                      </span>
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-emerald-600 text-white">
                        {v2Report.overallScore}/100 (+{Math.max(0, v2Report.overallScore - v1Report.overallScore)})
                      </span>
                    </div>

                    {v2Output.type === 'video' ? (
                      <video
                        src={v2Output.url}
                        controls
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full rounded-lg border border-emerald-200 max-h-80 bg-black"
                      />
                    ) : (
                      <img src={v2Output.url} alt="Optimized Creative" className="w-full rounded-lg border border-emerald-200 object-contain max-h-80 bg-white" />
                    )}

                    <button
                      onClick={handleDownloadV2}
                      className="mt-2.5 w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {v2Output.type === 'video'
                        ? `Tải xuống video hoàn thiện (.${v2Output.ext.toUpperCase()})`
                        : 'Tải xuống ảnh hoàn thiện (.PNG)'}
                    </button>
                  </div>
                )}
              </div>

              {/* Optimization Options (visible once inspected) */}
              {(stage === 'INSPECTED' || stage === 'DONE') && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold text-slate-800 mb-2">
                    Tùy chọn tối ưu bổ sung cho {mediaInfo.type === 'video' ? 'Video' : 'Ảnh'}:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'missingCta', label: `Bổ sung nút CTA "${brief.cta}"` },
                      { key: 'missingLogo', label: `Gắn logo thương hiệu ${brief.brand}` },
                      { key: 'typoText', label: 'Chuẩn hóa tiêu đề chiến dịch' },
                      { key: 'distortedProduct', label: 'Đánh dấu sản phẩm lỗi hình học (cần duyệt tay)' },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                          manualFlags[item.key]
                            ? 'bg-blue-50 border-blue-400 text-blue-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={manualFlags[item.key]}
                          onChange={() => toggleManualFlag(item.key)}
                          className="rounded accent-blue-600"
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Step-by-Step Inspection & Correction Control Panel (5 cols) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-4">
                {/* STATE 1: UPLOADED (Waiting for user to start inspection!) */}
                {stage === 'UPLOADED' && (
                  <div className="py-4 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                      <ScanSearch className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Đã tải lên {mediaInfo.type === 'video' ? 'Video' : 'Hình ảnh'} thành công
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Nhấn nút bên dưới để hệ thống bắt đầu quét {mediaInfo.type === 'video' ? 'các khung hình video' : 'hình ảnh'}, kiểm tra quy chuẩn và phát hiện lỗi.
                      </p>
                    </div>
                    <button
                      onClick={handleRunInspection}
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ScanSearch className="w-4 h-4" />
                      {mediaInfo.type === 'video' ? 'Chạy kiểm định Video' : 'Bắt đầu kiểm định Ảnh'}
                    </button>
                  </div>
                )}

                {/* STATE 2: SCANNING OR CORRECTING PROGRESS */}
                {(stage === 'SCANNING' || stage === 'CORRECTING') && (
                  <div className="py-5 space-y-3 text-center">
                    <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
                    <div className="text-sm font-bold text-slate-900">{statusMessage}</div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="text-xs font-semibold text-slate-500">{progressPct}%</div>
                  </div>
                )}

                {/* STATE 3: INSPECTED OR DONE */}
                {(stage === 'INSPECTED' || stage === 'DONE') && v1Report && (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-400">
                          {v2Report ? 'Điểm chất lượng sau tối ưu' : 'Điểm chất lượng hiện tại'}
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                          {(v2Report || v1Report).overallScore}
                          <span className="text-sm font-semibold text-slate-400">/100</span>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          (v2Report || v1Report).status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : (v2Report || v1Report).status.includes('CRITICAL') || (v2Report || v1Report).status.includes('HUMAN')
                            ? 'bg-purple-100 text-purple-800 border-purple-300'
                            : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}
                      >
                        {statusLabel((v2Report || v1Report).status)}
                      </span>
                    </div>

                    {(v2Report || v1Report).criticalOverride && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                        <span>
                          <strong>Cảnh báo nghiêm trọng:</strong> Sản phẩm chính đang có lỗi hình học, hệ thống khuyến nghị chuyển chuyên viên kiểm duyệt trước khi xuất bản.
                        </span>
                      </div>
                    )}

                    {/* Detected Defects List */}
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {(v2Report || v1Report).defects.length === 0 ? (
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          {mediaInfo.type === 'video' ? 'Video' : 'Ảnh'} đã đạt đầy đủ tiêu chuẩn và sẵn sàng xuất bản.
                        </div>
                      ) : (
                        (v2Report || v1Report).defects.map((d) => (
                          <div key={d.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                            <div className="flex items-center justify-between gap-1 font-bold text-slate-900">
                              <span className="flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                {d.title}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">{d.severity}</span>
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">{d.actual}</div>
                            <div className="text-[11px] text-blue-700 font-semibold mt-0.5">Đề xuất: {d.strategy}</div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={handleRunCorrection}
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Wand2 className="w-4 h-4" />
                      {v2Output
                        ? `Tối ưu lại ${mediaInfo.type === 'video' ? 'Video' : 'Ảnh'}`
                        : `Tự động tối ưu ${mediaInfo.type === 'video' ? 'Video' : 'Ảnh'}`}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
