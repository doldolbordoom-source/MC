import React, { useRef, useState } from 'react';
import { ArrowUp, Hammer, Box } from 'lucide-react';

interface MobileControlsProps {
  flying: boolean;
  onMoveInput: (mx: number, my: number, jump: boolean, breaking: boolean) => void;
  onPlace: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  flying,
  onMoveInput,
  onPlace,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const stateRef = useRef({ mx: 0, my: 0, jump: false, breaking: false });

  const emit = () => {
    const s = stateRef.current;
    onMoveInput(s.mx, s.my, s.jump, s.breaking);
  };

  const handleStickMove = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnobOffset({ x: dx, y: dy });
    stateRef.current.mx = Math.abs(dx / maxR) > 0.15 ? dx / maxR : 0;
    stateRef.current.my = flying && Math.abs(dy / maxR) > 0.2 ? dy / maxR : 0;
    emit();
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    stateRef.current.mx = 0;
    stateRef.current.my = 0;
    emit();
  };

  return (
    <div className="fixed inset-x-0 bottom-20 px-4 flex items-end justify-between pointer-events-none z-25">
      {/* Left Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handleStickMove(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pressure > 0) handleStickMove(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="w-28 h-28 rounded-full bg-stone-950/60 border-2 border-stone-500/70 relative flex items-center justify-center pointer-events-auto touch-none"
      >
        <div
          className="w-12 h-12 rounded-full bg-stone-200/80 border-2 border-white shadow-lg"
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
        />
      </div>

      {/* Right Action Cluster */}
      <div className="flex items-end gap-2.5 pointer-events-auto">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            stateRef.current.breaking = true;
            emit();
          }}
          onPointerUp={() => {
            stateRef.current.breaking = false;
            emit();
          }}
          onPointerCancel={() => {
            stateRef.current.breaking = false;
            emit();
          }}
          className="w-14 h-14 rounded-full bg-red-700/85 active:bg-red-600 border-2 border-red-300 text-white flex flex-col items-center justify-center text-[10px] font-bold shadow-lg touch-none"
        >
          <Hammer className="w-5 h-5" />
          Break
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onPlace();
          }}
          className="w-14 h-14 rounded-full bg-amber-700/85 active:bg-amber-600 border-2 border-amber-300 text-white flex flex-col items-center justify-center text-[10px] font-bold shadow-lg touch-none"
        >
          <Box className="w-5 h-5" />
          Place
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            stateRef.current.jump = true;
            emit();
          }}
          onPointerUp={() => {
            stateRef.current.jump = false;
            emit();
          }}
          onPointerCancel={() => {
            stateRef.current.jump = false;
            emit();
          }}
          className="w-14 h-14 rounded-full bg-lime-700/85 active:bg-lime-600 border-2 border-lime-300 text-white flex flex-col items-center justify-center text-[10px] font-bold shadow-lg touch-none"
        >
          <ArrowUp className="w-5 h-5" />
          Jump
        </button>
      </div>
    </div>
  );
};
