import {
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  FlaskConical,
  Image,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  TrainFront,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AssetSpecView } from './components/AssetSpecView';
import { CharacterDesignerDrawer } from './components/CharacterDesignerDrawer';
import { FinancialLabView } from './components/FinancialLabView';
import { TransportPackView } from './components/TransportPackView';
import { CharacterLabScene } from './scene/CharacterLabScene';
import {
  CharacterConfig,
  CUSTOM_CHARACTER_TEMPLATE,
  DEFAULT_CHARACTERS,
  LightingMood,
  TurntableAngle,
  ViewMode,
  WORK_ACTIONS,
  WorkAction,
} from './types/character';
import { ASSET_GLOBAL_PALETTE } from './types/assetSpec';
import { AppSection } from './types/transport';

const STORAGE_KEY = 'modular-character-lab-v4';
const LEGACY_STORAGE_KEYS = [
  'modular-character-lab-v3',
  'modular-character-lab-v2',
  'modular-character-lab-v1',
];

const REF_SHEETS: Record<AppSection, { title: string; url: string }> = {
  'character-lab': {
    title: 'Modular Construction Character Asset Library — Reference Sheet',
    url: '/assets/aistudio/Modular_Construction_Character_Asset_Library-1_71a01456.png',
  },
  'transport-pack': {
    title: 'Transportation Asset Specification Sheet — Reference Sheet',
    url: '/assets/aistudio/Transportation_Asset_Specification_Sheet-2_f47082b7.png',
  },
  'asset-spec': {
    title: 'Reusable 3D Asset Specification — Reference Sheet',
    url: '/assets/aistudio/Patternify_Lab__Reusable_3D_Asset_Specification-3_2444b03c.png',
  },
  'financial-lab': {
    title: 'Financial & Mathematical Asset Library — Reference Sheet',
    url: '/assets/aistudio/Patternify_Lab_Financial_Asset_Library-4_0f0e3a34.png',
  },
};

function loadSavedCharacters(): CharacterConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CharacterConfig[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // Migrate only user-created custom characters so built-in defaults receive updated colors & sit position
    for (const key of LEGACY_STORAGE_KEYS) {
      const legacy = localStorage.getItem(key);
      if (legacy) {
        const parsed = JSON.parse(legacy) as CharacterConfig[];
        if (Array.isArray(parsed)) {
          const customs = parsed.filter((c) => c.isCustom);
          if (customs.length > 0) return [...DEFAULT_CHARACTERS, ...customs];
          break;
        }
      }
    }
    return DEFAULT_CHARACTERS;
  } catch {
    return DEFAULT_CHARACTERS;
  }
}

export default function App() {
  const [section, setSection] = useState<AppSection>('character-lab');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CharacterLabScene | null>(null);

  const [characters, setCharacters] = useState<CharacterConfig[]>(loadSavedCharacters);
  const [selectedId, setSelectedId] = useState<string>('worker-orange');
  const [viewMode, setViewMode] = useState<ViewMode>('city');
  const [turntableAngle, setTurntableAngle] = useState<TurntableAngle>('hero');
  const [autoSpin, setAutoSpin] = useState(false);
  const [lighting, setLighting] = useState<LightingMood>('studio');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  // Sidebar footer utility controls (Ref Sheet & Palette work across all 4 sessions)
  const [assetPaletteOpen, setAssetPaletteOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [refSheetOpen, setRefSheetOpen] = useState(false);

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1200);
  };

  // Designer drawer state
  const [designerOpen, setDesignerOpen] = useState(false);
  const [designerMode, setDesignerMode] = useState<'create' | 'edit'>('create');
  const [draft, setDraft] = useState<CharacterConfig>(CUSTOM_CHARACTER_TEMPLATE);

  const selectedChar = useMemo(
    () => characters.find((c) => c.id === selectedId) ?? characters[0],
    [characters, selectedId],
  );

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
    } catch {
      // Ignore storage quota errors
    }
  }, [characters]);

  // Mount Character Lab Three.js scene when Character Lab tab is active (cleanly disposed when switching)
  useEffect(() => {
    if (section !== 'character-lab') return;
    const container = mountRef.current;
    if (!container) return;

    const controller = new CharacterLabScene(container, characters, {
      onSelectCharacter: (id) => {
        setSelectedId(id);
      },
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    sceneRef.current = controller;
    controller.setLightingMood(lighting);
    controller.setPlaying(playing);
    controller.setSpeed(speed);
    controller.setViewMode(viewMode);
    controller.setSelectedCharacter(selectedId, viewMode !== 'city');

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
    // Intentionally re-run only when switching active tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  // Sync character roster & edits into live scene
  useEffect(() => {
    sceneRef.current?.syncCharacters(characters);
  }, [characters]);

  // Sync selected character highlight
  useEffect(() => {
    if (selectedId) {
      sceneRef.current?.setSelectedCharacter(selectedId, viewMode !== 'city');
    }
  }, [selectedId, viewMode]);

  useEffect(() => {
    sceneRef.current?.setLightingMood(lighting);
  }, [lighting]);

  useEffect(() => {
    sceneRef.current?.setPlaying(playing);
  }, [playing]);

  useEffect(() => {
    sceneRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    sceneRef.current?.setAutoRotateTurntable(autoSpin);
  }, [autoSpin]);

  // Keyboard shortcut H to toggle Cinema / Zen mode (Character Lab only)
  useEffect(() => {
    if (section !== 'character-lab') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section]);

  const handleSelectCharacter = (id: string, focus = false) => {
    setSelectedId(id);
    sceneRef.current?.setSelectedCharacter(id, focus || viewMode !== 'city');
    if (focus) {
      setViewMode('focus');
      sceneRef.current?.setViewMode('focus');
    }
  };

  const handleActionChange = (action: WorkAction) => {
    if (!selectedChar) return;
    setCharacters((prev) =>
      prev.map((c) => (c.id === selectedChar.id ? { ...c, action } : c)),
    );
    sceneRef.current?.setCharacterAction(selectedChar.id, action);
  };

  const handleViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    setAutoSpin(false);
    sceneRef.current?.setViewMode(mode);
  };

  const handleTurntableAngle = (angle: TurntableAngle) => {
    setTurntableAngle(angle);
    setAutoSpin(false);
    sceneRef.current?.setTurntableAngle(angle);
  };

  const openCreateCharacter = () => {
    const customCount = characters.filter((c) => c.isCustom).length;
    const angle = customCount * 1.15;
    const spawnX = Number((Math.sin(angle) * 1.8).toFixed(2));
    const spawnZ = Number((1.95 + Math.cos(angle) * 0.9).toFixed(2));
    setDesignerMode('create');
    setDraft({
      ...CUSTOM_CHARACTER_TEMPLATE,
      id: `custom-${Date.now()}`,
      name: `Worker ${customCount + 1}`,
      homeX: spawnX,
      homeZ: spawnZ,
      homeYaw: 0,
      isCustom: true,
    });
    setDesignerOpen(true);
  };

  const openEditSelected = () => {
    if (!selectedChar) return;
    setDesignerMode('edit');
    setDraft({ ...selectedChar });
    setDesignerOpen(true);
  };

  const handleSaveDraft = () => {
    if (designerMode === 'create') {
      const next = { ...draft, name: draft.name.trim() || 'Custom Character' };
      setCharacters((prev) => [...prev, next]);
      setSelectedId(next.id);
      setDesignerOpen(false);
      setViewMode('focus');
      sceneRef.current?.setViewMode('focus');
    } else {
      setCharacters((prev) =>
        prev.map((c) => (c.id === draft.id ? { ...draft, name: draft.name.trim() || c.name } : c)),
      );
      setDesignerOpen(false);
    }
  };

  const handleDeleteCustom = () => {
    if (!draft.isCustom) return;
    setCharacters((prev) => {
      const filtered = prev.filter((c) => c.id !== draft.id);
      if (selectedId === draft.id && filtered.length > 0) {
        setSelectedId(filtered[0].id);
      }
      return filtered;
    });
    setDesignerOpen(false);
  };

  const handleResetDefaults = () => {
    setCharacters(DEFAULT_CHARACTERS);
    setSelectedId('worker-orange');
    setViewMode('city');
    sceneRef.current?.setViewMode('city');
  };

  const isLightBackdrop = lighting === 'daylight';

  return (
    <div
      className="flex w-screen h-screen overflow-hidden bg-[#090f1d] select-none"
      style={{ '--sidebar-w': '210px' } as React.CSSProperties}
    >
      {/* Separate Collapsible Left Session Sidebar */}
      {sidebarOpen ? (
        <nav className="w-[210px] shrink-0 h-full bg-[#0b1220] border-r border-slate-800 flex flex-col z-30">
          <div className="px-3.5 py-3.5 border-b border-slate-800/90 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-orange-600 flex items-center justify-center text-white font-display font-bold text-sm shadow shrink-0">
                P
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold text-white leading-tight truncate">
                  Patternify Lab
                </div>
                <div className="text-[10px] text-slate-400">3D Asset Studio</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2.5 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setSection('character-lab')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                section === 'character-lab'
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="leading-tight">Character Lab</div>
                <div
                  className={`text-[10px] leading-tight truncate ${
                    section === 'character-lab' ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  Workers & animations
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDesignerOpen(false);
                setSection('transport-pack');
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                section === 'transport-pack'
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <TrainFront className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="leading-tight">Transport Pack</div>
                <div
                  className={`text-[10px] leading-tight truncate ${
                    section === 'transport-pack' ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  Train, Car & Boat views
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDesignerOpen(false);
                setSection('asset-spec');
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                section === 'asset-spec'
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <FlaskConical className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="leading-tight">Asset Specification</div>
                <div
                  className={`text-[10px] leading-tight truncate ${
                    section === 'asset-spec' ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  6 reusable 3D assets
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDesignerOpen(false);
                setSection('financial-lab');
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                section === 'financial-lab'
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Coins className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="leading-tight">Financial Library</div>
                <div
                  className={`text-[10px] leading-tight truncate ${
                    section === 'financial-lab' ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  Coins, Factory, Ages
                </div>
              </div>
            </button>
          </div>

          <div className="mt-auto border-t border-slate-800/80">
            <div className="p-2.5 flex flex-col gap-1.5 border-b border-slate-800/80">
              <button
                type="button"
                onClick={() => setRefSheetOpen((v) => !v)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                  refSheetOpen
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-900/80 text-slate-200 hover:bg-slate-800 hover:text-white border border-slate-800'
                }`}
              >
                <Image
                  className={`w-3.5 h-3.5 shrink-0 ${
                    refSheetOpen ? 'text-slate-950' : 'text-amber-400'
                  }`}
                />
                Ref Sheet
              </button>
              <button
                type="button"
                onClick={() => setAssetPaletteOpen((v) => !v)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                  assetPaletteOpen
                    ? 'bg-slate-700 text-white font-semibold border border-slate-600'
                    : 'bg-slate-900/80 text-slate-200 hover:bg-slate-800 hover:text-white border border-slate-800'
                }`}
              >
                {assetPaletteOpen ? (
                  <PanelRightClose className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
                )}
                Palette
              </button>
            </div>
            <div className="px-4 py-3 text-[10px] text-slate-500">
              Sessions are fully isolated.
            </div>
          </div>
        </nav>
      ) : (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="fixed top-4 left-4 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700/80 text-xs font-medium text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shadow-lg"
          style={{ backgroundColor: 'rgba(11, 18, 32, 0.94)' }}
          title="Open sidebar"
          aria-label="Open sidebar"
        >
          <PanelLeftOpen className="w-4 h-4 text-amber-400" />
          Menu
        </button>
      )}

      {/* Active Session Workspace */}
      {section === 'transport-pack' ? (
        <TransportPackView sidebarClosed={!sidebarOpen} />
      ) : section === 'asset-spec' ? (
        <AssetSpecView
          sidebarClosed={!sidebarOpen}
          showRefSheet={false}
          onCloseRefSheet={() => setRefSheetOpen(false)}
        />
      ) : section === 'financial-lab' ? (
        <FinancialLabView sidebarClosed={!sidebarOpen} />
      ) : (
        <div className="relative flex-1 h-full overflow-hidden">
          {/* Isolated Full-Bleed WebGL Canvas Container */}
          <div ref={mountRef} className="absolute inset-0 w-full h-full" />

          {/* Graceful WebGL Context Lost Fallback */}
          {contextLost && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/95 text-slate-100 p-6">
              <div className="max-w-sm text-center space-y-2">
                <h2 className="font-display text-lg font-semibold">3D Viewport Paused</h2>
                <p className="text-sm text-slate-400">
                  Graphics context was interrupted. Reload the page to resume the live 3D character lab.
                </p>
              </div>
            </div>
          )}

          {/* Minimal Top-Left Identity */}
          <header
            className={`pointer-events-none absolute top-4 z-20 flex flex-col gap-0.5 transition-all ${
              sidebarOpen ? 'left-4' : 'left-24'
            }`}
          >
            <h1
              className={`font-display text-base font-semibold tracking-tight ${
                isLightBackdrop ? 'text-slate-900' : 'text-white'
              }`}
            >
              Modular Character Lab
            </h1>
        {selectedChar && (
          <p
            className={`text-xs ${
              isLightBackdrop ? 'text-slate-700' : 'text-slate-300'
            }`}
          >
            {selectedChar.name}
            <span className="mx-1.5 opacity-50">·</span>
            {WORK_ACTIONS.find((a) => a.id === selectedChar.action)?.label ?? selectedChar.action}
          </p>
        )}
      </header>

      {/* Top-Right Compact Engine Triggers */}
      {!designerOpen && (
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateCharacter}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Character
          </button>
          <button
            type="button"
            onClick={openEditSelected}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-100 text-xs font-medium border border-slate-700/80 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize
          </button>
          {characters.some((c) => c.isCustom) && (
            <button
              type="button"
              onClick={handleResetDefaults}
              className="p-1.5 rounded-lg text-slate-300 border border-slate-700/80 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              title="Reset to default 8 characters"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
              aria-label="Reset characters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Slide-Over Core Engine Designer */}
      <CharacterDesignerDrawer
        open={designerOpen}
        mode={designerMode}
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          if (designerMode === 'edit') {
            setCharacters((prev) => prev.map((c) => (c.id === next.id ? next : c)));
          }
        }}
        onSave={handleSaveDraft}
        onDelete={handleDeleteCustom}
        onClose={() => setDesignerOpen(false)}
      />

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96%] w-[940px] transition-transform duration-200 ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-30px)]'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-[11px] font-medium text-slate-200 border border-b-0 border-slate-700/80 hover:text-white transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          aria-expanded={dockOpen}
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

        {/* Main Dock Panel (no backdrop-filter over WebGL) */}
        <div
          className="w-full rounded-xl border border-slate-700/80 shadow-2xl px-3 py-2.5 flex flex-col gap-2"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
        >
          {/* Row 1: Character Roster */}
          <div className="flex items-center gap-1.5 overflow-x-auto dock-scroll pb-0.5">
            <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap shrink-0">
              People
            </span>
            {characters.map((c) => {
              const active = c.id === selectedChar?.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCharacter(c.id, false)}
                  onDoubleClick={() => handleSelectCharacter(c.id, true)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/25"
                    style={{ backgroundColor: c.hasHardHat ? c.hardHatColor : c.primaryColor }}
                    aria-hidden="true"
                  />
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Row 2: Active Character Work & Movement Actions */}
          <div className="flex items-center gap-1 overflow-x-auto dock-scroll pt-1 border-t border-slate-800/90">
            <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap shrink-0">
              Work
            </span>
            {WORK_ACTIONS.map((a) => {
              const active = selectedChar?.action === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  title={a.hint}
                  onClick={() => handleActionChange(a.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>

          {/* Row 3: Camera Views, Turntable Angles, Lighting & Playback */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/90">
            {/* View Mode + Turntable Angle Controls */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center rounded-md bg-slate-900/90 p-0.5 border border-slate-800">
                {(['city', 'focus', 'turntable'] as ViewMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleViewMode(m)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      viewMode === m
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m === 'city' ? 'City View' : m === 'focus' ? 'Inspect Work' : 'Turntable'}
                  </button>
                ))}
              </div>

              {viewMode === 'turntable' && (
                <div className="flex items-center gap-1">
                  {(['hero', 'front', 'side', 'back'] as TurntableAngle[]).map((ang) => (
                    <button
                      key={ang}
                      type="button"
                      onClick={() => handleTurntableAngle(ang)}
                      className={`px-2 py-1 rounded text-[11px] capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                        turntableAngle === ang && !autoSpin
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                          : 'bg-slate-800/80 text-slate-300 hover:text-white'
                      }`}
                    >
                      {ang === 'hero' ? '3/4' : ang}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAutoSpin((s) => !s)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] cursor-pointer whitespace-nowrap shrink-0 ${
                      autoSpin
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800/80 text-slate-300 hover:text-white'
                    }`}
                    title="Auto-rotate character"
                  >
                    <RotateCw className="w-3 h-3" />
                    Spin
                  </button>
                </div>
              )}
            </div>

            {/* Right Controls: Lighting & Playback */}
            <div className="flex items-center gap-2.5">
              <div className="flex items-center rounded-md bg-slate-900/90 p-0.5 border border-slate-800">
                {(['studio', 'daylight', 'dusk'] as LightingMood[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLighting(m)}
                    className={`px-2 py-1 rounded text-[11px] capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      lighting === m
                        ? 'bg-slate-700 text-white font-medium'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="p-1.5 rounded-md bg-slate-800 text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
                  aria-label={playing ? 'Pause animations' : 'Play animations'}
                  title={playing ? 'Pause (Space)' : 'Play (Space)'}
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="range"
                  min={0.3}
                  max={2.0}
                  step={0.1}
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  className="w-16 studio-slider"
                  aria-label="Animation speed"
                />
                <span className="text-[11px] text-slate-300 tabular-nums w-7 text-right">
                  {speed.toFixed(1)}x
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
        </div>
      )}

      {/* Global Color Palette Drawer (Available Across All 4 Sessions) */}
      {assetPaletteOpen && (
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
              onClick={() => setAssetPaletteOpen(false)}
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

      {/* Unified Reference Sheet Modal for Active Session */}
      {refSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.88)' }}
          onClick={() => setRefSheetOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#0b1220] border border-slate-700 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                {REF_SHEETS[section].title}
              </span>
              <button
                type="button"
                onClick={() => setRefSheetOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Close reference sheet"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={REF_SHEETS[section].url}
              alt={REF_SHEETS[section].title}
              className="w-full h-auto max-h-[82vh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>
  );
}
