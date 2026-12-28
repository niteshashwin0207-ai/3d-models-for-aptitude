import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Dices,
  Droplets,
  FlaskConical,
  PanelRightClose,
  Pause,
  Play,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AssetSpecScene } from '../assetSpec/AssetSpecScene';
import {
  ASSET_GLOBAL_PALETTE,
  ASSET_SPEC_LIST,
  ASSET_VIEW_OPTIONS,
  AssetSpecId,
  AssetViewId,
  JarTelemetry,
  MixtureTelemetry,
  TankTelemetry,
} from '../types/assetSpec';

const ASSET_ICONS: Record<AssetSpecId, typeof FlaskConical> = {
  mixture: FlaskConical,
  'liquid-tank': Droplets,
  scale: Scale,
  clock: Clock,
  jar: Dices,
  coin: Coins,
};

const SPEC_SHEET_URL =
  '/assets/aistudio/Patternify_Lab__Reusable_3D_Asset_Specification-3_2444b03c.png';

export function AssetSpecView({
  sidebarClosed = false,
  paletteOpen = false,
  onClosePalette,
  showRefSheet = false,
  onCloseRefSheet,
}: {
  sidebarClosed?: boolean;
  paletteOpen?: boolean;
  onClosePalette?: () => void;
  showRefSheet?: boolean;
  onCloseRefSheet?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AssetSpecScene | null>(null);

  const [asset, setAsset] = useState<AssetSpecId>('mixture');
  const [view, setView] = useState<AssetViewId>('iso');
  const [dockOpen, setDockOpen] = useState(true);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // Mixture state
  const [milkTilt, setMilkTilt] = useState(0);
  const [waterTilt, setWaterTilt] = useState(0);
  const [capInput, setCapInput] = useState('1000');
  const [milkInput, setMilkInput] = useState('0');
  const [waterInput, setWaterInput] = useState('0');
  const [mixTel, setMixTel] = useState<MixtureTelemetry>({
    milkTiltDeg: 0,
    waterTiltDeg: 0,
    milkSourceMl: 600,
    waterSourceMl: 600,
    containerCapacityMl: 1000,
    mixedMilkMl: 0,
    mixedWaterMl: 0,
    soluteMl: 260,
    mixTotalMl: 260,
    milkPct: 0,
    waterPct: 0,
    solutePct: 100,
    isMilkPouring: false,
    isWaterPouring: false,
  });

  // Liquid Tank state
  const [tankPlaying, setTankPlaying] = useState(true);
  const [inletOpen, setInletOpen] = useState(true);
  const [outletOpen, setOutletOpen] = useState(true);
  const [inletRate, setInletRate] = useState(20);
  const [outletRate, setOutletRate] = useState(10);
  const [tankTel, setTankTel] = useState<TankTelemetry>({
    liters: 54,
    inletOpen: true,
    outletOpen: true,
    inletRate: 20,
    outletRate: 10,
    netRate: 10,
  });

  // Secondary asset states
  const [scaleLeft, setScaleLeft] = useState(3);
  const [scaleRight, setScaleRight] = useState(2);
  const [clockSpeed, setClockSpeed] = useState(1.0);
  const [clockAngle, setClockAngle] = useState(159);
  const [jarTel, setJarTel] = useState<JarTelemetry>({
    redCount: 5,
    blueCount: 3,
    lastDrawn: null,
  });

  const activeMeta = useMemo(
    () => ASSET_SPEC_LIST.find((a) => a.id === asset) ?? ASSET_SPEC_LIST[0],
    [asset],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = new AssetSpecScene(container, {
      onMixtureTelemetry: (t) => setMixTel(t),
      onTankTelemetry: (t) => setTankTel(t),
      onJarTelemetry: (t) => setJarTel(t),
      onClockAngle: (deg) => setClockAngle(deg),
    });
    sceneRef.current = controller;

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleSelectAsset = (next: AssetSpecId) => {
    setAsset(next);
    setView('iso');
    sceneRef.current?.setAssetAndView(next, 'iso');
  };

  const handleSelectView = (nextView: AssetViewId) => {
    setView(nextView);
    sceneRef.current?.setAssetAndView(asset, nextView);
  };

  const handleMilkTilt = (deg: number) => {
    setMilkTilt(deg);
    sceneRef.current?.setMilkTilt(deg);
  };

  const handleWaterTilt = (deg: number) => {
    setWaterTilt(deg);
    sceneRef.current?.setWaterTilt(deg);
  };

  const handleContainerCap = (raw: string) => {
    setCapInput(raw);
    const val = parseFloat(raw);
    if (!Number.isNaN(val) && val >= 100 && val <= 5000) {
      sceneRef.current?.setContainerCapacityMl(val);
    }
  };

  const handleContainerMilk = (raw: string) => {
    setMilkInput(raw);
    const val = parseFloat(raw);
    if (!Number.isNaN(val) && val >= 0) {
      sceneRef.current?.setMixedMilkMl(val);
    }
  };

  const handleContainerWater = (raw: string) => {
    setWaterInput(raw);
    const val = parseFloat(raw);
    if (!Number.isNaN(val) && val >= 0) {
      sceneRef.current?.setMixedWaterMl(val);
    }
  };

  const handleResetMixture = () => {
    setMilkTilt(0);
    setWaterTilt(0);
    setCapInput('1000');
    setMilkInput('0');
    setWaterInput('0');
    sceneRef.current?.resetMixture();
  };

  const handleToggleInlet = () => {
    const next = !inletOpen;
    setInletOpen(next);
    sceneRef.current?.setTankInletOpen(next);
  };

  const handleToggleOutlet = () => {
    const next = !outletOpen;
    setOutletOpen(next);
    sceneRef.current?.setTankOutletOpen(next);
  };

  const handleInletRate = (r: number) => {
    setInletRate(r);
    sceneRef.current?.setTankInletRate(r);
  };

  const handleOutletRate = (r: number) => {
    setOutletRate(r);
    sceneRef.current?.setTankOutletRate(r);
  };

  const handleToggleTankPlay = () => {
    const next = !tankPlaying;
    setTankPlaying(next);
    sceneRef.current?.setTankPlaying(next);
  };

  const handleResetTank = () => {
    setTankPlaying(true);
    setInletOpen(true);
    setOutletOpen(true);
    setInletRate(20);
    setOutletRate(10);
    sceneRef.current?.resetTank();
  };

  const handleScaleChange = (side: 'left' | 'right', delta: number) => {
    const nextL = side === 'left' ? Math.max(0, Math.min(9, scaleLeft + delta)) : scaleLeft;
    const nextR = side === 'right' ? Math.max(0, Math.min(9, scaleRight + delta)) : scaleRight;
    setScaleLeft(nextL);
    setScaleRight(nextR);
    sceneRef.current?.setScaleWeights(nextL, nextR);
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1200);
  };

  return (
    <div className="relative flex flex-1 h-full overflow-hidden bg-[#09101d] select-none">
      {/* Main 3D Viewport Area */}
      <div className="relative flex-1 h-full overflow-hidden">
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Top Header + Asset Selector Strip */}
        <div
          className={`absolute top-4 z-20 flex flex-wrap items-center gap-3 transition-all ${
            sidebarClosed ? 'left-24' : 'left-4'
          }`}
        >
          <div className="pointer-events-none flex flex-col">
            <h1 className="font-display text-sm font-semibold tracking-tight text-white">
              Asset Specification
            </h1>
            <p className="text-[11px] text-slate-400">
              {activeMeta.code} · {activeMeta.subtitle}
            </p>
          </div>

          <div
            className="flex items-center gap-1 rounded-lg border border-slate-700/80 p-1"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.92)' }}
          >
            {ASSET_SPEC_LIST.map((item) => {
              const Icon = ASSET_ICONS[item.id];
              const active = item.id === asset;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectAsset(item.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-orange-600 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* Spec Sheet Reference Modal */}
        {showRefSheet && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-6">
            <div className="relative max-w-5xl w-full rounded-xl border border-slate-700 bg-[#0b1220] p-3 shadow-2xl">
              <div className="flex items-center justify-between px-2 pb-2">
                <div className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                  Reusable 3D Asset Specification Reference
                </div>
                <button
                  type="button"
                  onClick={() => onCloseRefSheet?.()}
                  className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  aria-label="Close reference sheet"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={SPEC_SHEET_URL}
                alt="Reusable 3D Asset Specification Reference"
                className="w-full h-auto rounded-lg border border-slate-800 object-contain max-h-[80vh]"
              />
            </div>
          </div>
        )}

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1 flex items-center gap-1 px-3 py-1 rounded-t-lg border border-b-0 border-slate-700/80 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.92)' }}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Controls
              </>
            )}
          </button>

          {dockOpen && (
            <div
              className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-slate-700/80 px-3.5 py-2.5 shadow-2xl"
              style={{ backgroundColor: 'rgba(11, 18, 32, 0.94)' }}
            >
              {/* Asset-Specific Live Controls */}
              {asset === 'mixture' && (
                <>
                  {/* Milk Beaker Tilt */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMilkTilt(milkTilt > 20 ? 0 : 44)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        milkTilt > 20
                          ? 'bg-amber-100 text-slate-950'
                          : 'bg-slate-800 text-amber-100 hover:bg-slate-700'
                      }`}
                    >
                      {milkTilt > 20 ? 'Stop Milk' : 'Pour Milk'}
                    </button>
                    <label className="flex items-center gap-1 text-[11px] text-slate-300 whitespace-nowrap">
                      <input
                        type="range"
                        min={0}
                        max={64}
                        step={1}
                        value={milkTilt}
                        onChange={(e) => handleMilkTilt(parseFloat(e.target.value))}
                        className="w-16 accent-amber-200 cursor-pointer"
                      />
                      <span className="font-mono text-[10px] w-7 text-right text-amber-100">
                        {mixTel.milkTiltDeg}°
                      </span>
                    </label>
                  </div>

                  {/* Water Beaker Tilt */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleWaterTilt(waterTilt > 20 ? 0 : 42)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        waterTilt > 20
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                      }`}
                    >
                      {waterTilt > 20 ? 'Stop Water' : 'Pour Water'}
                    </button>
                    <label className="flex items-center gap-1 text-[11px] text-slate-300 whitespace-nowrap">
                      <input
                        type="range"
                        min={0}
                        max={64}
                        step={1}
                        value={waterTilt}
                        onChange={(e) => handleWaterTilt(parseFloat(e.target.value))}
                        className="w-16 accent-sky-400 cursor-pointer"
                      />
                      <span className="font-mono text-[10px] w-7 text-right text-sky-300">
                        {mixTel.waterTiltDeg}°
                      </span>
                    </label>
                  </div>

                  <div className="h-6 w-px bg-slate-700/80" />

                  {/* Editable Overall Container Capacity, Milk & Water Counts (ml) */}
                  <div className="flex items-center gap-2 text-[11px] whitespace-nowrap">
                    <label className="flex items-center gap-1 text-slate-300">
                      <span className="text-purple-300">Max</span>
                      <input
                        type="number"
                        min={100}
                        max={5000}
                        step={50}
                        value={capInput}
                        onChange={(e) => handleContainerCap(e.target.value)}
                        onBlur={() => setCapInput(String(mixTel.containerCapacityMl))}
                        className="w-14 rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-purple-200 focus:border-purple-400 focus:outline-none"
                        title="Container capacity (ml)"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-slate-300">
                      <span className="text-sky-300">Water</span>
                      <input
                        type="number"
                        min={0}
                        max={mixTel.containerCapacityMl}
                        step={50}
                        value={mixTel.isWaterPouring ? String(mixTel.mixedWaterMl) : waterInput}
                        onChange={(e) => handleContainerWater(e.target.value)}
                        onBlur={() => setWaterInput(String(mixTel.mixedWaterMl))}
                        className="w-14 rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-sky-200 focus:border-sky-400 focus:outline-none"
                        title="Water inside container (ml)"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-slate-300">
                      <span className="text-amber-100">Milk</span>
                      <input
                        type="number"
                        min={0}
                        max={mixTel.containerCapacityMl}
                        step={50}
                        value={mixTel.isMilkPouring ? String(mixTel.mixedMilkMl) : milkInput}
                        onChange={(e) => handleContainerMilk(e.target.value)}
                        onBlur={() => setMilkInput(String(mixTel.mixedMilkMl))}
                        className="w-14 rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-amber-100 focus:border-amber-300 focus:outline-none"
                        title="Milk inside container (ml)"
                      />
                    </label>
                  </div>

                  <div className="h-6 w-px bg-slate-700/80" />

                  {/* Live Mixture Readout */}
                  <div className="flex items-center gap-2 text-[11px] font-mono whitespace-nowrap">
                    <span className="text-amber-100">M {mixTel.milkPct}%</span>
                    <span className="text-sky-300">W {mixTel.waterPct}%</span>
                    <span className="text-purple-300">
                      {mixTel.mixTotalMl}/{mixTel.containerCapacityMl} ml
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetMixture}
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Refill
                  </button>
                </>
              )}

              {asset === 'liquid-tank' && (
                <>
                  <button
                    type="button"
                    onClick={handleToggleTankPlay}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      tankPlaying ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-100'
                    }`}
                  >
                    {tankPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {tankPlaying ? 'Pause' : 'Play'}
                  </button>

                  {/* Inlet A Control */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleInlet}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        inletOpen ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      Inlet A
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={2}
                      value={inletRate}
                      onChange={(e) => handleInletRate(parseFloat(e.target.value))}
                      className="w-16 accent-emerald-500 cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-emerald-300 w-12">
                      +{inletOpen ? inletRate : 0} L/h
                    </span>
                  </div>

                  {/* Outlet B Control */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleOutlet}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        outletOpen ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      Outlet B
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={2}
                      value={outletRate}
                      onChange={(e) => handleOutletRate(parseFloat(e.target.value))}
                      className="w-16 accent-red-500 cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-red-300 w-12">
                      -{outletOpen ? outletRate : 0} L/h
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-mono whitespace-nowrap">
                    <span className="text-sky-300">{tankTel.liters.toFixed(1)} L</span>
                    <span className={tankTel.netRate >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                      ({tankTel.netRate >= 0 ? '+' : ''}
                      {tankTel.netRate} L/h)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetTank}
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </>
              )}

              {asset === 'scale' && (
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Left Coins</span>
                    <button
                      type="button"
                      onClick={() => handleScaleChange('left', -1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono text-amber-300 w-4 text-center">{scaleLeft}</span>
                    <button
                      type="button"
                      onClick={() => handleScaleChange('left', 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div className="h-4 w-px bg-slate-700/80" />
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Right Coins</span>
                    <button
                      type="button"
                      onClick={() => handleScaleChange('right', -1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono text-amber-300 w-4 text-center">{scaleRight}</span>
                    <button
                      type="button"
                      onClick={() => handleScaleChange('right', 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {asset === 'clock' && (
                <div className="flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-2 text-slate-300">
                    <span>Speed</span>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      step={0.5}
                      value={clockSpeed}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setClockSpeed(v);
                        sceneRef.current?.setClockSpeed(v);
                      }}
                      className="w-24 accent-amber-500 cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-amber-300 w-8">{clockSpeed.toFixed(1)}x</span>
                  </label>
                  <div className="font-mono text-xs text-amber-400">Angle {clockAngle}°</div>
                </div>
              )}

              {asset === 'jar' && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-red-400 font-semibold">Red: {jarTel.redCount}</span>
                  <span className="text-blue-400 font-semibold">Blue: {jarTel.blueCount}</span>
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.shuffleJar()}
                    className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    Shuffle
                  </button>
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.drawJarBall()}
                    className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                  >
                    Draw Ball
                  </button>
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.resetJar()}
                    className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              )}

              <div className="h-5 w-px bg-slate-700/80" />

              {/* Front / Side / Isometric Views */}
              <div className="flex items-center gap-1">
                {ASSET_VIEW_OPTIONS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectView(v.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      view === v.id
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Right Global Color Palette (Exact Spec Swatches) */}
      {paletteOpen && (
        <aside className="w-[248px] shrink-0 h-full border-l border-slate-800 bg-[#0b1220] text-slate-100 flex flex-col overflow-y-auto dock-scroll">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/90">
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-amber-400 uppercase">
                Global Palette
              </h2>
              <p className="text-[10px] text-slate-400">Click any swatch to copy hex</p>
            </div>
            <button
              type="button"
              onClick={() => onClosePalette?.()}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Hide palette"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-2.5 space-y-1">
            {ASSET_GLOBAL_PALETTE.map((swatch) => {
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
                      className="w-5 h-4 rounded-sm shrink-0 border border-white/15"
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
        </aside>
      )}
    </div>
  );
}
