
import React, { useEffect, useRef } from 'react';

interface DrawingPadProps {
  onClear?: () => void;
  onFinish?: () => void;
}

const DrawingPad: React.FC<DrawingPadProps> = ({ onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Set initial styles
    ctx.strokeStyle = '#4f46e5'; // Indigo color
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let drawing = false;

    const getPos = (e: any) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      const clientY = e.clientY || (e.touches && e.touches[0].clientY);
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    };

    const start = (e: any) => {
      drawing = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    const end = () => {
      drawing = false;
      ctx.beginPath();
    };

    const draw = (e: any) => {
      if (!drawing) return;
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mouseup', end);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchend', end);
    canvas.addEventListener('touchmove', draw, { passive: false });

    return () => {
      canvas.removeEventListener('mousedown', start);
      canvas.removeEventListener('mouseup', end);
      canvas.removeEventListener('mousemove', draw);
      canvas.removeEventListener('touchstart', start);
      canvas.removeEventListener('touchend', end);
      canvas.removeEventListener('touchmove', draw);
    };
  }, []);

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-4xl animate-fade-in">
      <div className="w-full flex justify-between items-center mb-4">
        <h3 className="text-xl font-black uppercase tracking-widest text-slate-800">Creative Canvas</h3>
        <div className="flex gap-4">
          <button 
            onClick={handleClear} 
            className="px-6 py-3 bg-slate-50 text-slate-600 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 border-slate-100 hover:bg-slate-200 transition-all shadow-sm"
          >
            Clear
          </button>
          <button 
            onClick={onFinish} 
            className="px-6 py-3 bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 border-emerald-400 hover:bg-emerald-600 transition-all shadow-md"
          >
            Finish & Earn XP
          </button>
        </div>
      </div>
      <div className="w-full bg-white border-4 border-slate-100 rounded-[3rem] overflow-hidden shadow-2xl">
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={500} 
          className="w-full h-full cursor-crosshair touch-none bg-slate-50"
        />
      </div>
      <p className="text-slate-400 text-xs font-bold italic">Doodle your ideas or solve a problem visually!</p>
    </div>
  );
};

export default DrawingPad;
