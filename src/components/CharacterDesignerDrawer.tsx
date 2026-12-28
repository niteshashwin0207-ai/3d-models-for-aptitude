import { Trash2, X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  CharacterConfig,
  HAIR_STYLES,
  HAIR_SWATCHES,
  HAND_PROPS,
  OUTFIT_STYLES,
  SKIN_PALETTE,
  WORK_ACTIONS,
} from '../types/character';

interface CharacterDesignerDrawerProps {
  open: boolean;
  mode: 'create' | 'edit';
  draft: CharacterConfig;
  onChange: (next: CharacterConfig) => void;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

export function CharacterDesignerDrawer({
  open,
  mode,
  draft,
  onChange,
  onSave,
  onDelete,
  onClose,
}: CharacterDesignerDrawerProps) {
  if (!open) return null;

  const update = <K extends keyof CharacterConfig>(key: K, value: CharacterConfig[K]) => {
    onChange({ ...draft, [key]: value });
  };

  const toggleFlags: { key: keyof CharacterConfig; label: string }[] = [
    { key: 'hasHardHat', label: 'Hard Hat' },
    { key: 'hasGlasses', label: 'Glasses' },
    { key: 'hasHeadset', label: 'Headset' },
    { key: 'hasMustache', label: 'Mustache' },
    { key: 'hasToolBelt', label: 'Tool Belt' },
    { key: 'hasBackpack', label: 'Backpack' },
    { key: 'hasGloves', label: 'Gloves' },
  ];

  return (
    <aside
      className="fixed top-4 right-4 bottom-4 z-30 w-[320px] max-w-[92vw] flex flex-col rounded-xl border border-slate-700/80 shadow-2xl text-slate-100"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
      aria-label={mode === 'create' ? 'Design New Character' : 'Edit Character'}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
        <div>
          <h2 className="font-display text-sm font-semibold text-white tracking-tight">
            {mode === 'create' ? 'Design New Character' : 'Edit Character'}
          </h2>
          <p className="text-[11px] text-slate-400">
            Core modular character engine
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close designer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto dock-scroll px-4 py-3 space-y-4 text-xs">
        {/* Name & Role */}
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] text-slate-400 block mb-1">Name</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => update('name', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              maxLength={24}
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400 block mb-1">Role</span>
            <input
              type="text"
              value={draft.role}
              onChange={(e) => update('role', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              maxLength={24}
            />
          </label>
        </div>

        {/* Scale */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-slate-400">Height Scale</span>
            <span className="text-[11px] text-slate-300 tabular-nums">{draft.scale.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.78}
            max={1.16}
            step={0.02}
            value={draft.scale}
            onChange={(e) => update('scale', parseFloat(e.target.value))}
            className="w-full studio-slider"
          />
          <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
            <span>Child</span>
            <span>Standard</span>
            <span>Tall Adult</span>
          </div>
        </div>

        {/* Outfit & Work Action */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Outfit</span>
          <div className="grid grid-cols-2 gap-1.5">
            {OUTFIT_STYLES.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => update('outfit', o.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  draft.outfit === o.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Skin Tone */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Skin Tone</span>
          <div className="flex flex-wrap gap-1.5">
            {SKIN_PALETTE.map((sw) => (
              <button
                key={sw.hex}
                type="button"
                title={sw.label}
                onClick={() => update('skinColor', sw.hex)}
                className={`w-6 h-6 rounded-md cursor-pointer transition-transform ${
                  draft.skinColor.toLowerCase() === sw.hex.toLowerCase()
                    ? 'ring-2 ring-amber-400 scale-110'
                    : 'ring-1 ring-slate-700'
                }`}
                style={{ backgroundColor: sw.hex }}
                aria-label={sw.label}
              />
            ))}
          </div>
        </div>

        {/* Primary Color */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Shirt / Hoodie Color</span>
          <div className="flex flex-wrap gap-1.5">
            {ACCENT_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => update('primaryColor', hex)}
                className={`w-5 h-5 rounded-md cursor-pointer transition-transform ${
                  draft.primaryColor.toLowerCase() === hex.toLowerCase()
                    ? 'ring-2 ring-amber-400 scale-110'
                    : 'ring-1 ring-slate-700'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Primary color ${hex}`}
              />
            ))}
          </div>
        </div>

        {/* Pants Color */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Trousers Color</span>
          <div className="flex flex-wrap gap-1.5">
            {['#475569', '#334155', '#2E3440', '#9C7D5C', '#1E293B', '#52525B', '#1E3A5F'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => update('pantsColor', hex)}
                className={`w-5 h-5 rounded-md cursor-pointer transition-transform ${
                  draft.pantsColor.toLowerCase() === hex.toLowerCase()
                    ? 'ring-2 ring-amber-400 scale-110'
                    : 'ring-1 ring-slate-700'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Pants color ${hex}`}
              />
            ))}
          </div>
        </div>

        {/* Hair Style & Color */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Hair Style</span>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {HAIR_STYLES.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => update('hairStyle', h.id)}
                className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                  draft.hairStyle === h.id
                    ? 'bg-slate-200 text-slate-900 font-medium'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => update('hairColor', hex)}
                className={`w-5 h-5 rounded-md cursor-pointer ${
                  draft.hairColor.toLowerCase() === hex.toLowerCase()
                    ? 'ring-2 ring-amber-400 scale-110'
                    : 'ring-1 ring-slate-700'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Hair color ${hex}`}
              />
            ))}
          </div>
        </div>

        {/* Accessories */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Characteristics & Gear</span>
          <div className="flex flex-wrap gap-1.5">
            {toggleFlags.map((f) => {
              const active = Boolean(draft[f.key]);
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => update(f.key, !active as never)}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white font-medium'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hand Prop */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Default Material Prop</span>
          <select
            value={draft.handProp}
            onChange={(e) => update('handProp', e.target.value as CharacterConfig['handProp'])}
            className="w-full px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
          >
            {HAND_PROPS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Default Action */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-1.5">Work Animation</span>
          <select
            value={draft.action}
            onChange={(e) => update('action', e.target.value as CharacterConfig['action'])}
            className="w-full px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
          >
            {WORK_ACTIONS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} — {a.hint}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 border-t border-slate-800 flex items-center gap-2 shrink-0">
        {mode === 'edit' && draft.isCustom && onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="p-2 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-950/70 transition-colors cursor-pointer"
            title="Remove custom character"
            aria-label="Remove character"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-medium transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="flex-1 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
        >
          {mode === 'create' ? 'Spawn into City' : 'Apply Changes'}
        </button>
      </div>
    </aside>
  );
}
