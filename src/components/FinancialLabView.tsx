import {
  BarChart3,
  Box,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Factory,
  Image,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GrowthEasingMode } from '../financial/coinsCratesGrowth';
import { FinancialScene } from '../financial/FinancialScene';
import {
  AgeFocusMode,
  AgeTimelineTelemetry,
  FactoryTelemetry,
  FINANCIAL_ASSET_LIST,
  FINANCIAL_COLOR_PALETTE,
  FINANCIAL_VIEW_OPTIONS,
  FinancialAssetId,
  FinancialViewId,
  RedistributionTelemetry,
} from '../types/financial';

const FINANCIAL_ICONS: Record<FinancialAssetId, typeof Coins> = {
  coins: Coins,
  crates: Box,
  growth: TrendingUp,
  factory: Factory,
  chairs: Users,
  redistribution: BarChart3,
  ages: CalendarClock,
};

const REF_SHEET_URL = '/assets/aistudio/Patternify_Lab_Financial_Asset_Library-4_0f0e3a34.png';

export function FinancialLabView({ sidebarClosed = false }: { sidebarClosed?: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<FinancialScene | null>(null);

  const [asset, setAsset] = useState<FinancialAssetId>('factory');
  const [view, setView] = useState<FinancialViewId>('iso');
  const [dockOpen, setDockOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [showRefSheet, setShowRefSheet] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // Module 1: Coins
  const [coinCounts, setCoinCounts] = useState<[number, number, number, number]>([3, 6, 11, 16]);
  const [coinSpread, setCoinSpread] = useState(false);
  const [coinShowValue, setCoinShowValue] = useState(true);

  // Module 2: Crates
  const [cratesGrouped, setCratesGrouped] = useState(false);
  const [cratesLabels, setCratesLabels] = useState(true);

  // Module 3: Growth / Loss (individually customizable bars + speed/max/easing!)
  const [compareMode, setCompareMode] = useState(false);
  const [showPercent, setShowPercent] = useState(true);
  const [growthSpeed, setGrowthSpeed] = useState(1.0);
  const [growthMax, setGrowthMax] = useState(240);
  const [growthEasing, setGrowthEasing] = useState<GrowthEasingMode>('bounce');
  const [gBars, setGBars] = useState<{ val: number; pct: number }[]>([
    { val: 72, pct: 12 },
    { val: 118, pct: 28 },
    { val: 166, pct: 46 },
    { val: 224, pct: 68 },
  ]);
  const [dBars, setDBars] = useState<{ val: number; pct: number }[]>([
    { val: 196, pct: 0 },
    { val: 150, pct: -23 },
    { val: 104, pct: -47 },
    { val: 58, pct: -70 },
  ]);
  const [editSide, setEditSide] = useState<'growth' | 'decline'>('growth');
  const [editIdx, setEditIdx] = useState(0);

  // Module 4: Factory
  const [factoryTel, setFactoryTel] = useState<FactoryTelemetry>({
    running: true,
    outputRate: 1.0,
    productCount: 12,
    machineCount: 1,
  });

  // Module 5: Chairs
  const [seatedCount, setSeatedCount] = useState(2);
  const [selectK, setSelectK] = useState(2);
  const [highlightGroups, setHighlightGroups] = useState(false);

  // Module 6: Redistribution / Averages
  const [redistTel, setRedistTel] = useState<RedistributionTelemetry>({
    values: [20, 18, 16, 12, 14],
    mean: 16,
    isAnimating: false,
    highlightMode: 'none',
  });

  // Module 7: Age Timelines
  const [ageFocus, setAgeFocus] = useState<AgeFocusMode>('pair');
  const [showAgeCubes, setShowAgeCubes] = useState(false);
  const [ageTel, setAgeTel] = useState<AgeTimelineTelemetry>({
    fatherBase: 40,
    sonBase: 10,
    yearsOffset: 0,
    fatherAge: 40,
    sonAge: 10,
    ratioText: '4.00 : 1',
    matchedCondition: 'Father = 4 × Son',
  });

  const activeMeta = useMemo(
    () => FINANCIAL_ASSET_LIST.find((a) => a.id === asset) ?? FINANCIAL_ASSET_LIST[0],
    [asset],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = new FinancialScene(container, {
      onFactoryTelemetry: (t) => setFactoryTel(t),
      onRedistributionTelemetry: (t) => setRedistTel(t),
      onAgeTelemetry: (t) => setAgeTel(t),
    });
    sceneRef.current = controller;

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleSelectAsset = (next: FinancialAssetId) => {
    setAsset(next);
    setView('iso');
    sceneRef.current?.setAssetAndView(next, 'iso');
  };

  const handleSelectView = (nextView: FinancialViewId) => {
    setView(nextView);
    sceneRef.current?.setAssetAndView(asset, nextView);
  };

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex((c) => (c === hex ? null : c)), 1400);
  };

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-[#0c1426]">
      {/* Isolated Full-Bleed WebGL Viewport */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top-Left Minimal Identity */}
      <header
        className={`pointer-events-none absolute top-4 z-20 flex flex-col gap-0.5 transition-all ${
          sidebarClosed ? 'left-24' : 'left-4'
        }`}
      >
        <h1 className="font-display text-base font-semibold tracking-tight text-white">
          Financial &amp; Math Library
        </h1>
        <p className="text-xs text-slate-300">
          <span className="text-amber-400 font-medium">{activeMeta.number}</span>
          <span className="mx-1.5 opacity-50">·</span>
          {activeMeta.title}
        </p>
      </header>

      {/* Top-Right Compact Triggers */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowRefSheet(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-100 text-xs font-medium border border-slate-700/80 hover:bg-slate-800 transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
        >
          <Image className="w-3.5 h-3.5 text-amber-400" />
          Ref Sheet
        </button>
        <button
          type="button"
          onClick={() => setPaletteOpen((p) => !p)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-100 text-xs font-medium border border-slate-700/80 hover:bg-slate-800 transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
          aria-expanded={paletteOpen}
        >
          {paletteOpen ? (
            <PanelRightClose className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <PanelRightOpen className="w-3.5 h-3.5 text-amber-400" />
          )}
          Palette
        </button>
      </div>

      {/* Collapsible Right Color Palette Drawer */}
      {paletteOpen && (
        <aside
          className="absolute top-14 right-4 z-20 w-60 max-h-[65vh] overflow-y-auto rounded-xl border border-slate-700/80 shadow-2xl p-3 dock-scroll"
          style={{ backgroundColor: 'rgba(11, 18, 32, 0.94)' }}
        >
          <div className="text-[11px] font-semibold text-slate-200 mb-2">
            Library Color Palette
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {FINANCIAL_COLOR_PALETTE.map((sw) => (
              <button
                key={sw.hex + sw.name}
                type="button"
                onClick={() => copyHex(sw.hex)}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-slate-900/80 hover:bg-slate-800 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-4 h-4 rounded shrink-0 border border-white/15"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span className="text-[11px] text-slate-200 truncate">{sw.name}</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 shrink-0">
                  {copiedHex === sw.hex ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    sw.hex
                  )}
                </span>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Toggleable Reference Sheet Modal */}
      {showRefSheet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.88)' }}
          onClick={() => setShowRefSheet(false)}
        >
          <div
            className="relative max-w-5xl w-full bg-slate-950 border border-slate-700 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800">
              <span className="text-xs font-semibold text-white">
                Financial &amp; Mathematical Asset Library — Reference Sheet
              </span>
              <button
                type="button"
                onClick={() => setShowRefSheet(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close reference sheet"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={REF_SHEET_URL}
              alt="Financial and Mathematical Asset Library Reference Sheet"
              className="w-full h-auto max-h-[82vh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96%] w-[980px] transition-transform duration-200 ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-30px)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockOpen((d) => !d)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-[11px] font-medium text-slate-200 border border-b-0 border-slate-700/80 hover:text-white transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          aria-expanded={dockOpen}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        <div
          className="w-full rounded-xl border border-slate-700/80 shadow-2xl px-3 py-2.5 flex flex-col gap-2"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.93)' }}
        >
          {/* Row 1: 7 Asset Module Switcher + Camera Views */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto dock-scroll pb-0.5">
              {FINANCIAL_ASSET_LIST.map((item) => {
                const Icon = FINANCIAL_ICONS[item.id];
                const active = item.id === asset;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAsset(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold shadow'
                        : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.shortTitle}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center rounded-md bg-slate-900/90 p-0.5 border border-slate-800 shrink-0">
              {FINANCIAL_VIEW_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectView(opt.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    view === opt.id
                      ? 'bg-slate-200 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Contextual Asset Controls */}
          <div className="pt-1.5 border-t border-slate-800/90 flex flex-wrap items-center gap-2.5 text-xs text-slate-200">
            {asset === 'coins' && (
              <>
                <span className="text-[11px] text-slate-400">Presets:</span>
                {([
                  ['1·5·10·20', [1, 5, 10, 20]],
                  ['3·6·11·16', [3, 6, 11, 16]],
                  ['2·4·8·12', [2, 4, 8, 12]],
                ] as [string, [number, number, number, number]][]).map(([label, vals]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setCoinCounts(vals);
                      sceneRef.current?.setCoinCounts(vals);
                    }}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const next: [number, number, number, number] = coinCounts.map((v) =>
                      Math.min(20, v + 1),
                    ) as [number, number, number, number];
                    setCoinCounts(next);
                    sceneRef.current?.setCoinCounts(next);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Stack
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: [number, number, number, number] = coinCounts.map((v) =>
                      Math.max(1, v - 1),
                    ) as [number, number, number, number];
                    setCoinCounts(next);
                    sceneRef.current?.setCoinCounts(next);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] cursor-pointer"
                >
                  <Minus className="w-3 h-3" /> Unstack
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !coinSpread;
                    setCoinSpread(next);
                    sceneRef.current?.setCoinSpread(next);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                    coinSpread ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {coinSpread ? 'Gather Stacks' : 'Spread Stacks'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !coinShowValue;
                    setCoinShowValue(next);
                    sceneRef.current?.setCoinShowValue(next);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                    coinShowValue ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  ₹ Labels
                </button>
              </>
            )}

            {asset === 'crates' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const next = !cratesGrouped;
                    setCratesGrouped(next);
                    sceneRef.current?.setCratesGrouped(next);
                  }}
                  className={`px-3 py-1 rounded text-[11px] font-medium cursor-pointer ${
                    cratesGrouped ? 'bg-amber-500 text-slate-950' : 'bg-blue-600 text-white'
                  }`}
                >
                  {cratesGrouped ? 'Return to Pedestal' : 'Group in Trays'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !cratesLabels;
                    setCratesLabels(next);
                    sceneRef.current?.setCratesShowLabels(next);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                    cratesLabels ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Labels
                </button>
              </>
            )}

            {asset === 'growth' && (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.triggerGrowthAnim()}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" /> Growth
                  </button>
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.triggerDeclineAnim()}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <TrendingDown className="w-3.5 h-3.5" /> Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !compareMode;
                      setCompareMode(next);
                      sceneRef.current?.setGrowthCompareMode(next);
                    }}
                    className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                      compareMode ? 'bg-blue-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {compareMode ? 'Step View' : 'Compare'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showPercent;
                      setShowPercent(next);
                      sceneRef.current?.setGrowthShowPercent(next);
                    }}
                    className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                      showPercent ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    % Labels
                  </button>

                  <label className="flex items-center gap-1 text-[11px] text-slate-300">
                    <span>Max</span>
                    <input
                      type="number"
                      min={50}
                      max={10000}
                      step={20}
                      value={growthMax}
                      onChange={(e) => {
                        const v = Math.max(50, Math.min(10000, parseInt(e.target.value, 10) || 240));
                        setGrowthMax(v);
                        sceneRef.current?.setGrowthMaxScale(v);
                      }}
                      className="w-14 rounded bg-slate-900 border border-slate-700 px-1 py-0.5 font-mono text-[11px] text-sky-200 focus:outline-none"
                    />
                  </label>

                  <label className="flex items-center gap-1 text-[11px] text-slate-300">
                    <span>Ease</span>
                    <select
                      value={growthEasing}
                      onChange={(e) => {
                        const m = e.target.value as GrowthEasingMode;
                        setGrowthEasing(m);
                        sceneRef.current?.setGrowthEasing(m);
                      }}
                      className="rounded bg-slate-900 border border-slate-700 px-1 py-0.5 text-[11px] text-slate-200 focus:outline-none cursor-pointer"
                    >
                      <option value="bounce">Bounce</option>
                      <option value="smooth">Smooth</option>
                      <option value="step">Step</option>
                      <option value="instant">Instant</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1 text-[11px] text-slate-300">
                    <span>Speed</span>
                    <input
                      type="range"
                      min={0.2}
                      max={4}
                      step={0.1}
                      value={growthSpeed}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setGrowthSpeed(v);
                        sceneRef.current?.setGrowthSpeed(v);
                      }}
                      className="w-16 studio-slider"
                    />
                    <span className="font-mono text-[10px] text-sky-300 w-7">{growthSpeed.toFixed(1)}×</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setGrowthSpeed(1.0);
                      setGrowthMax(240);
                      setGrowthEasing('bounce');
                      setGBars([
                        { val: 72, pct: 12 },
                        { val: 118, pct: 28 },
                        { val: 166, pct: 46 },
                        { val: 224, pct: 68 },
                      ]);
                      setDBars([
                        { val: 196, pct: 0 },
                        { val: 150, pct: -23 },
                        { val: 104, pct: -47 },
                        { val: 58, pct: -70 },
                      ]);
                      sceneRef.current?.resetGrowthDefaults();
                    }}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    title="Reset bars"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Individual Bar Editor */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80 text-[11px]">
                  <span className="text-slate-400">Bar:</span>
                  {(['growth', 'decline'] as const).map((side) =>
                    [0, 1, 2, 3].map((idx) => {
                      const active = editSide === side && editIdx === idx;
                      const isG = side === 'growth';
                      return (
                        <button
                          key={`${side}-${idx}`}
                          type="button"
                          onClick={() => {
                            setEditSide(side);
                            setEditIdx(idx);
                          }}
                          className={`px-1.5 py-0.5 rounded font-mono cursor-pointer border ${
                            active
                              ? isG
                                ? 'bg-emerald-600 text-white border-emerald-400'
                                : 'bg-red-600 text-white border-red-400'
                              : isG
                                ? 'bg-slate-900 text-emerald-300 border-emerald-900/80 hover:bg-slate-800'
                                : 'bg-slate-900 text-red-300 border-red-900/80 hover:bg-slate-800'
                          }`}
                        >
                          {isG ? `G${idx + 1}` : `L${idx + 1}`}
                        </button>
                      );
                    }),
                  )}
                  <div className="h-4 w-px bg-slate-700 mx-0.5" />
                  {(() => {
                    const cur = editSide === 'growth' ? gBars[editIdx] : dBars[editIdx];
                    const apply = (val: number, pct: number) => {
                      if (editSide === 'growth') {
                        const next = gBars.map((b, i) => (i === editIdx ? { val, pct } : b));
                        setGBars(next);
                      } else {
                        const next = dBars.map((b, i) => (i === editIdx ? { val, pct } : b));
                        setDBars(next);
                      }
                      sceneRef.current?.setGrowthBarConfig(editSide, editIdx, val, pct);
                    };
                    return (
                      <>
                        <label className="flex items-center gap-1 text-slate-300">
                          <span>Value</span>
                          <input
                            type="number"
                            min={5}
                            max={growthMax}
                            step={5}
                            value={cur.val}
                            onChange={(e) => apply(parseFloat(e.target.value) || 5, cur.pct)}
                            className="w-14 rounded bg-slate-900 border border-slate-700 px-1 py-0.5 font-mono text-white focus:outline-none"
                          />
                        </label>
                        <label className="flex items-center gap-1 text-slate-300">
                          <span>%</span>
                          <input
                            type="number"
                            min={-999}
                            max={999}
                            step={1}
                            value={cur.pct}
                            onChange={(e) => apply(cur.val, parseInt(e.target.value, 10) || 0)}
                            className="w-14 rounded bg-slate-900 border border-slate-700 px-1 py-0.5 font-mono text-white focus:outline-none"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => sceneRef.current?.triggerGrowthBarAnim(editSide, editIdx)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-white cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Replay {editSide === 'growth' ? `G${editIdx + 1}` : `L${editIdx + 1}`}
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            {asset === 'factory' && (
              <>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.setFactoryRunning(!factoryTel.running)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold cursor-pointer"
                >
                  {factoryTel.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {factoryTel.running ? 'Pause Line' : 'Start Line'}
                </button>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Rate</span>
                  <input
                    type="range"
                    min={0.2}
                    max={4.0}
                    step={0.1}
                    value={Math.min(4, factoryTel.outputRate)}
                    onChange={(e) => sceneRef.current?.setFactoryRate(parseFloat(e.target.value))}
                    className="w-20 studio-slider"
                  />
                  <input
                    type="number"
                    min={0.1}
                    max={8.0}
                    step={0.1}
                    value={factoryTel.outputRate.toFixed(1)}
                    onChange={(e) => {
                      const v = Math.max(0.1, Math.min(8.0, parseFloat(e.target.value) || 1));
                      sceneRef.current?.setFactoryRate(v);
                    }}
                    className="w-12 rounded bg-slate-900 border border-slate-700 px-1 py-0.5 text-[11px] tabular-nums text-sky-300 focus:outline-none"
                  />
                  <span className="text-[10px] text-sky-300">×</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    sceneRef.current?.setFactoryMachines(factoryTel.machineCount === 1 ? 2 : 1)
                  }
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] cursor-pointer"
                >
                  {factoryTel.machineCount === 1 ? '+ Add Machine' : '− Remove Machine'}
                </button>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.resetFactoryCounter()}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Count ({factoryTel.productCount})
                </button>
              </>
            )}

            {asset === 'chairs' && (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Seated</span>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={seatedCount}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      setSeatedCount(n);
                      sceneRef.current?.setChairsSeatedCount(n);
                    }}
                    className="w-20 studio-slider"
                  />
                  <span className="text-[11px] tabular-nums w-4 text-amber-300">{seatedCount}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Select k</span>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={selectK}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      setSelectK(n);
                      sceneRef.current?.setChairsSelectK(n);
                    }}
                    className="w-20 studio-slider"
                  />
                  <span className="text-[11px] tabular-nums w-4 text-sky-300">{selectK}</span>
                </div>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.rearrangeChairs()}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" /> Rearrange
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !highlightGroups;
                    setHighlightGroups(next);
                    sceneRef.current?.setChairsHighlightGroups(next);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                    highlightGroups ? 'bg-purple-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  Highlight Groups
                </button>
              </>
            )}

            {asset === 'redistribution' && (
              <>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.animateRedistribution()}
                  className="flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Play className="w-3 h-3" /> Animate Redistribution
                </button>
                <button
                  type="button"
                  onClick={() =>
                    sceneRef.current?.setRedistHighlight(
                      redistTel.highlightMode === 'none' ? 'above-below' : 'none',
                    )
                  }
                  className={`px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                    redistTel.highlightMode === 'above-below'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  Highlight Above/Below
                </button>
                <div className="flex items-center gap-1">
                  {redistTel.values.map((v, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-0.5 bg-slate-900/90 border border-slate-700/80 rounded px-1 py-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => sceneRef.current?.adjustTowerValue(idx, -1)}
                        className="p-0.5 hover:text-amber-400 cursor-pointer"
                        aria-label={`Decrease tower ${idx + 1}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-[11px] tabular-nums w-5 text-center font-semibold text-indigo-300">
                        {v}
                      </span>
                      <button
                        type="button"
                        onClick={() => sceneRef.current?.adjustTowerValue(idx, 1)}
                        className="p-0.5 hover:text-amber-400 cursor-pointer"
                        aria-label={`Increase tower ${idx + 1}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold tabular-nums">
                  Mean = {redistTel.mean}
                </span>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.resetRedistribution()}
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Reset towers to 20, 18, 16, 12, 14"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {asset === 'ages' && (
              <>
                <div className="flex items-center rounded-md bg-slate-900 p-0.5 border border-slate-800">
                  {([
                    ['pair', 'Father & Son'],
                    ['father', 'Father Only'],
                    ['son', 'Son Only'],
                  ] as [AgeFocusMode, string][]).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setAgeFocus(m);
                        sceneRef.current?.setAgeFocusMode(m);
                      }}
                      className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                        ageFocus === m
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    Timeline Meter
                  </span>
                  <input
                    type="range"
                    min={-5}
                    max={30}
                    step={1}
                    value={ageTel.yearsOffset}
                    onChange={(e) => sceneRef.current?.setAgeYearsOffset(parseInt(e.target.value, 10))}
                    className="w-36 studio-slider"
                  />
                  <span className="text-[11px] tabular-nums font-semibold text-amber-300 w-14">
                    {ageTel.yearsOffset === 0
                      ? 'Present'
                      : `${ageTel.yearsOffset > 0 ? '+' : ''}${ageTel.yearsOffset} yrs`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-200 border border-pink-500/40">
                    <span className="font-medium">Father</span>
                    <button
                      type="button"
                      onClick={() => sceneRef.current?.setFatherAge(ageTel.fatherAge - 1)}
                      className="p-0.5 hover:text-white cursor-pointer"
                      aria-label="Decrease father age"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={4}
                      max={85}
                      value={ageTel.fatherAge}
                      onChange={(e) =>
                        sceneRef.current?.setFatherAge(parseInt(e.target.value, 10) || 4)
                      }
                      className="w-10 text-center rounded bg-slate-950/80 border border-pink-400/40 py-0.5 tabular-nums font-mono text-[11px] text-pink-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => sceneRef.current?.setFatherAge(ageTel.fatherAge + 1)}
                      className="p-0.5 hover:text-white cursor-pointer"
                      aria-label="Increase father age"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <input
                      type="range"
                      min={4}
                      max={85}
                      value={ageTel.fatherAge}
                      onChange={(e) =>
                        sceneRef.current?.setFatherAge(parseInt(e.target.value, 10))
                      }
                      className="w-16 accent-pink-400 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-500/40">
                    <span className="font-medium">Son</span>
                    <button
                      type="button"
                      onClick={() => sceneRef.current?.setSonAge(ageTel.sonAge - 1)}
                      className="p-0.5 hover:text-white cursor-pointer"
                      aria-label="Decrease son age"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={4}
                      max={85}
                      value={ageTel.sonAge}
                      onChange={(e) =>
                        sceneRef.current?.setSonAge(parseInt(e.target.value, 10) || 4)
                      }
                      className="w-10 text-center rounded bg-slate-950/80 border border-blue-400/40 py-0.5 tabular-nums font-mono text-[11px] text-blue-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => sceneRef.current?.setSonAge(ageTel.sonAge + 1)}
                      className="p-0.5 hover:text-white cursor-pointer"
                      aria-label="Increase son age"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <input
                      type="range"
                      min={4}
                      max={85}
                      value={ageTel.sonAge}
                      onChange={(e) =>
                        sceneRef.current?.setSonAge(parseInt(e.target.value, 10))
                      }
                      className="w-16 accent-sky-400 cursor-pointer"
                    />
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded border tabular-nums font-semibold ${
                      ageTel.matchedCondition
                        ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {ageTel.matchedCondition ?? ageTel.ratioText}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !showAgeCubes;
                    setShowAgeCubes(next);
                    sceneRef.current?.setAgeShowCubes(next);
                  }}
                  className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                    showAgeCubes ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Cubes
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
