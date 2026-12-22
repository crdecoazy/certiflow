'use client';
import React, { useRef, useState, useEffect } from 'react';
import { PenTool, Upload, Type, RotateCcw, Check, Sparkles } from 'lucide-react';

export default function SignaturePad({
  value,
  onChange,
  defaultName = '',
  signatoryTitle = 'Signatory'
}) {
  const [mode, setMode] = useState('draw'); // 'draw' | 'type' | 'upload'
  const [typedText, setTypedText] = useState(defaultName || '');
  const [fontFamily, setFontFamily] = useState('cursive');
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef(null);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // If existing value is an image, draw it
    if (value && mode === 'draw') {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value;
    }
  }, [mode]);

  // Sync defaultName with typedText when defaultName changes
  useEffect(() => {
    if (defaultName && !typedText) {
      setTypedText(defaultName);
    }
  }, [defaultName]);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      onChange(dataUrl);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onChange(null);
  };

  // Generate signature from typed text
  const generateTypedSignature = () => {
    if (!typedText.trim()) return;
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, 400, 120);
    ctx.fillStyle = '#0F172A';
    ctx.font = `italic 36px ${fontFamily}, 'Brush Script MT', 'Dancing Script', cursive`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedText, 200, 60);

    const dataUrl = canvas.toDataURL('image/png');
    onChange(dataUrl);
  };

  // Handle uploaded image file
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target.result;
      onChange(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800">
          {signatoryTitle} E-Signature
        </span>

        {/* Mode Selector */}
        <div className="flex bg-white rounded-lg p-0.5 border border-slate-200 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-all ${
              mode === 'draw' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3 h-3" /> Draw
          </button>
          <button
            type="button"
            onClick={() => setMode('type')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-all ${
              mode === 'type' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Type className="w-3 h-3" /> Type
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-all ${
              mode === 'upload' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3 h-3" /> Upload
          </button>
        </div>
      </div>

      {/* DRAW MODE */}
      {mode === 'draw' && (
        <div className="space-y-2">
          <div className="relative bg-white rounded-xl border border-slate-300 overflow-hidden shadow-inner">
            <canvas
              ref={canvasRef}
              width={360}
              height={100}
              className="w-full h-[100px] cursor-crosshair touch-none"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
            <div className="absolute bottom-1 right-2 text-[10px] text-slate-400 select-none pointer-events-none">
              Sign above the line
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] text-slate-400">Draw with your mouse or stylus</span>
            <button
              type="button"
              onClick={clearCanvas}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-200 border border-slate-300"
            >
              <RotateCcw className="w-3 h-3" /> Clear Pad
            </button>
          </div>
        </div>
      )}

      {/* TYPE MODE */}
      {mode === 'type' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Type signatory name..."
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
            />
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
            >
              <option value="cursive">Classic Cursive</option>
              <option value="'Brush Script MT', cursive">Brush Script</option>
              <option value="'Segoe Script', cursive">Segoe Script</option>
              <option value="'Lucida Handwriting', cursive">Lucida Hand</option>
            </select>
          </div>

          <button
            type="button"
            onClick={generateTypedSignature}
            className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" /> Generate Digital Signature
          </button>
        </div>
      )}

      {/* UPLOAD MODE */}
      {mode === 'upload' && (
        <div className="space-y-2">
          <label className="border border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer bg-white transition-colors">
            <Upload className="w-5 h-5 text-blue-600 mb-1" />
            <span className="text-xs font-semibold text-blue-600">Upload signature image (PNG / JPG)</span>
            <span className="text-[10px] text-slate-400">Transparent PNG recommended</span>
            <input
              type="file"
              accept="image/png, image/jpeg, image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      )}

      {/* CURRENT SIGNATURE PREVIEW */}
      {value && (
        <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Check className="w-2.5 h-2.5" />
            </div>
            <span className="text-[11px] font-semibold text-emerald-800">E-Signature Ready</span>
          </div>

          <div className="h-9 px-3 bg-white rounded-lg border border-slate-200 flex items-center shadow-2xs">
            <img src={value} alt="Signature Preview" className="max-h-7 max-w-[120px] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
