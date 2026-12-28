import {
  Anchor,
  ArrowLeftRight,
  Car,
  Check,
  MoveLeft,
  MoveRight,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  TrainFront,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TransportPackScene } from '../transport/TransportPackScene';
import {
  MotionDirection,
  TRANSPORT_COLOR_PALETTE,
  TRANSPORT_MATERIALS,
  TRANSPORT_SYSTEMS,
  TransportSystemId,
  TransportViewId,
} from '../types/transport';

const SYSTEM_ICONS = {
  train: TrainFront,
  car: Car,
  boat: Anchor,
} as const;

export function TransportPackView({ sidebarClosed = false }: { sidebarClosed?: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TransportPackScene | null>(null);

  const [system, setSystem] = useState<TransportSystemId>('train');
  const [view, setView] = useState<TransportViewId>('iso');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [direction, setDirection] = useState<MotionDirection>('auto');
  const [specOpen, setSpecOpen] = useState(true);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const activeMeta = useMemo(
    () => TRANSPORT_SYSTEMS.find((s) => s.id === system) ?? TRANSPORT_SYSTEMS[0],
    [system],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = new TransportPackScene(container);
    sceneRef.current = controller;

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleSelectSystem = (nextSys: TransportSystemId) => {
    const meta = TRANSPORT_SYSTEMS.find((s) => s.id === nextSys) ?? TRANSPORT_SYSTEMS[0];
    setSystem(nextSys);
    setView(meta.defaultView);
    sceneRef.current?.setSystemAndView(nextSys, meta.defaultView);
  };

  const handleSelectView = (nextView: TransportViewId) => {
    setView(nextView);
    if (nextView === 'motion') setIsPlaying(true);
    sceneRef.current?.setSystemAndView(system, nextView);
  };

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    sceneRef.current?.setMotionPlaying(next);
  };

  const handleSetDirection = (nextDir: MotionDirection) => {
    setDirection(nextDir);
    sceneRef.current?.setMotionDirection(nextDir);
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    sceneRef.current?.setMotionSpeed(nextSpeed);
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1200);
  };

  return (
    <div className="relative flex flex-1 h-full overflow-hidden bg-[#0c1424] select-none">
      {/* Main 3D Viewport Area */}
      <div className="relative flex-1 h-full overflow-hidden">
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Top Header + System Switcher */}
        <div
          className={`absolute top-4 z-20 flex flex-wrap items-center gap-3 pointer-events-auto transition-all ${
            sidebarClosed ? 'left-24' : 'left-4'
          }`}
        >
          <div className="pointer-events-none flex flex-col">
            <h1 className="font-display text-sm font-semibold tracking-tight text-white">
              Transport & Environment Pack
            </h1>
            <p className="text-[11px] text-slate-400">{activeMeta.subtitle}</p>
          </div>

          <div
            className="flex items-center gap-1 rounded-lg border border-slate-700/80 p-1"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.92)' }}
          >
            {TRANSPORT_SYSTEMS.map((sys) => {
              const Icon = SYSTEM_ICONS[sys.id];
              const active = sys.id === system;
              return (
                <button
                  key={sys.id}
                  type="button"
                  onClick={() => handleSelectSystem(sys.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {sys.title.replace(' System', '')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle Spec Sheet Panel Button */}
        {!specOpen && (
          <button
            type="button"
            onClick={() => setSpecOpen(true)}
            className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700/80 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.92)' }}
          >
            <PanelRightOpen className="w-3.5 h-3.5" />
            Spec Panel
          </button>
        )}

        {/* Motion Loop Controls (shown directly above View bar in Motion Loop mode) */}
        {view === 'motion' && (
          <div
            className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-xl border border-slate-700/80 px-3 py-1.5 shadow-xl"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.94)' }}
          >
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isPlaying
                  ? 'bg-orange-600 text-white hover:bg-orange-500'
                  : 'bg-slate-700 text-slate-100 hover:bg-slate-600'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            <div className="h-4 w-px bg-slate-700/80" />

            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'auto', label: 'Back & Forth', Icon: ArrowLeftRight },
                  { id: 'forward', label: 'Forward', Icon: MoveRight },
                  { id: 'reverse', label: 'Reverse', Icon: MoveLeft },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = direction === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSetDirection(id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="h-4 w-px bg-slate-700/80" />

            <label className="flex items-center gap-2 text-[11px] text-slate-300 whitespace-nowrap shrink-0">
              <span>Speed</span>
              <input
                type="range"
                min={0.25}
                max={2.5}
                step={0.05}
                value={speed}
                onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                className="w-20 accent-orange-500 cursor-pointer"
              />
              <span className="font-mono text-[10px] text-slate-400 w-8 text-right">
                {speed.toFixed(1)}x
              </span>
            </label>
          </div>
        )}

        {/* Bottom View Selector Bar */}
        <div
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 rounded-xl border border-slate-700/80 px-2 py-2 shadow-2xl"
          style={{ backgroundColor: 'rgba(11, 18, 32, 0.94)' }}
        >
          <span className="text-[11px] font-medium text-slate-400 px-2 whitespace-nowrap shrink-0">
            Views
          </span>
          {activeMeta.views.map((v) => {
            const active = v.id === view;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handleSelectView(v.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? v.id === 'motion'
                      ? 'bg-orange-600 text-white font-semibold'
                      : 'bg-blue-600 text-white font-semibold'
                    : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Exact Color Palette & Materials Spec Sidebar */}
      {specOpen && (
        <aside className="w-[268px] shrink-0 h-full border-l border-slate-800 bg-[#0b1220] text-slate-100 flex flex-col overflow-y-auto dock-scroll">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/90">
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-amber-400 uppercase">
                Color Palette (Exact)
              </h2>
              <p className="text-[10px] text-slate-400">Click any swatch to copy hex</p>
            </div>
            <button
              type="button"
              onClick={() => setSpecOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Hide spec panel"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-2.5 space-y-1">
            {TRANSPORT_COLOR_PALETTE.map((swatch) => {
              const isCopied = copiedHex === swatch.hex;
              return (
                <button
                  key={swatch.hex + swatch.name}
                  type="button"
                  onClick={() => handleCopyHex(swatch.hex)}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-slate-800/80 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-4 rounded-sm shrink-0 border border-white/15 shadow-sm"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="text-[11px] text-slate-200 truncate">{swatch.name}</span>
                  </div>
                  <span className="flex items-center gap-1 text-[10px] font-mono text-slate-400 shrink-0">
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      swatch.hex
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Materials & Look */}
          <div className="mt-2 px-4 py-3 border-t border-slate-800/90">
            <h3 className="text-xs font-semibold tracking-wide text-amber-400 uppercase mb-3">
              Materials & Look
            </h3>
            <div className="grid grid-cols-4 gap-2 text-center">
              {TRANSPORT_MATERIALS.map((mat) => (
                <div key={mat.id} className="flex flex-col items-center gap-1">
                  <div
                    className="w-10 h-10 rounded-full border border-white/15 shadow-lg"
                    style={{ background: mat.gradient }}
                  />
                  <span className="text-[10px] font-semibold text-slate-200">{mat.label}</span>
                  <span className="text-[9px] leading-tight text-slate-400">{mat.usage}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Motion & Inspection Summary */}
          <div className="mt-auto px-4 py-3 border-t border-slate-800/90 text-[11px] text-slate-400 space-y-1">
            <div className="font-semibold text-slate-200 text-[11px]">
              {view === 'motion' ? 'Motion Loop Active' : 'Static Inspection'}
            </div>
            <p className="leading-snug text-[10px]">
              {view === 'motion'
                ? 'Drag to orbit freely while watching forward and reverse motion, spinning wheels, and river wake.'
                : 'Drag to orbit any static angle. Choose Motion Loop to animate the scene.'}
            </p>
          </div>
        </aside>
      )}
    </div>
  );
}
