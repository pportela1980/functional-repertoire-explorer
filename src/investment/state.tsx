import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import definition from '../../investment-model/model-config.json';
import examples from '../../investment-model/portfolios.json';
import { allocatedUsd, presetDraft, readScenario, runScenario, scenarioPacket, validateDraft, type Comparison, type Draft, type InvestmentId, type ModelConfiguration, type Preset, type SavedScenario } from '../../investment-model/index.js';

export const model = definition as unknown as ModelConfiguration;
export const presets = examples as Preset[];
const STORAGE_KEY = 'functional-repertoire:investment-demo:necocli:v1';
const INITIAL = presetDraft(model, presets.find(p => p.id === 'articulated')!);
const initialScenario: SavedScenario = { id: 'current', name: 'Articulated mix', draft: INITIAL };

function readStorage(): { saved: SavedScenario[]; notice: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { saved: [], notice: '' };
    const packets: unknown = JSON.parse(raw);
    if (!Array.isArray(packets)) throw Error('Invalid saved portfolios.');
    const saved: SavedScenario[] = []; let skipped = 0;
    for (const packet of packets) {
      try { const item = readScenario(model, packet); if (saved.some(s => s.id === item.id)) throw Error('Duplicate ID'); saved.push(item); } catch { skipped++; }
    }
    return { saved, notice: skipped ? `${skipped} saved portfolio(s) use incompatible assumptions and are not compared.` : '' };
  } catch { return { saved: [], notice: 'Saved portfolios could not be read. You can still run the model in this session.' }; }
}

interface InvestmentState {
  draft: Draft; name: string; setName: (name: string) => void; lastRun: SavedScenario; comparison: Comparison;
  saved: SavedScenario[]; month: number; setMonth: (month: number) => void; playing: boolean; setPlaying: (playing: boolean) => void;
  compareBudget: number; setCompareBudget: (budget: number) => void; selected: string[]; setSelected: (ids: string[]) => void;
  notice: string; dirty: boolean; errors: string[]; setBudget: (budget: number) => void; setAmount: (id: InvestmentId, amount: number) => void;
  run: () => void; load: (scenario: SavedScenario) => void; loadPreset: (id: string) => void; save: () => void; remove: (id: string) => void;
}
const Context = createContext<InvestmentState | null>(null);

export function InvestmentProvider({ children }: { children: ReactNode }) {
  const [stored] = useState(readStorage);
  const [draft, setDraft] = useState<Draft>(INITIAL), [name, setName] = useState('Articulated mix');
  const [lastRun, setLastRun] = useState<SavedScenario>(initialScenario);
  const [saved, setSaved] = useState(stored.saved), [notice, setNotice] = useState(stored.notice);
  const [month, setMonth] = useState(18), [playing, setPlaying] = useState(false);
  const [compareBudget, setCompareBudget] = useState(model.defaultBudgetUsd);
  const [selected, setSelected] = useState(presets.map(p => p.id));
  const comparison = useMemo(() => runScenario(model, lastRun.draft), [lastRun]);
  const errors = validateDraft(model, draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(lastRun.draft);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setMonth(m => { if (m >= model.settings.horizon) { setPlaying(false); return m; } return m + 1; }), 400);
    return () => window.clearInterval(timer);
  }, [playing]);
  const persist = (next: SavedScenario[]) => {
    setSaved(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next.map(s => scenarioPacket(model, s)))); setNotice('Portfolio saved in this browser.'); return true; }
    catch { setNotice('Browser storage is unavailable. Portfolios remain available for this session; export a JSON copy to keep them.'); return false; }
  };
  const load = (scenario: SavedScenario) => {
    if (validateDraft(model, scenario.draft).length) return;
    setDraft(structuredClone(scenario.draft)); setName(scenario.name); setLastRun(structuredClone(scenario)); setMonth(18); setPlaying(false); setNotice('');
  };
  const value: InvestmentState = {
    draft, name, setName, lastRun, comparison, saved, month, setMonth, playing, setPlaying, compareBudget, setCompareBudget, selected, setSelected, notice, dirty, errors,
    setBudget: budgetUsd => {
      if (!Number.isFinite(budgetUsd)) return;
      setDraft(old => ({ budgetUsd, allocationUsd: Object.fromEntries(Object.entries(old.allocationUsd).map(([id, amount]) => [id, old.budgetUsd > 0 ? amount / old.budgetUsd * budgetUsd : 0])) as Draft['allocationUsd'] }));
    },
    setAmount: (id, amount) => { setDraft(old => ({ ...old, allocationUsd: { ...old.allocationUsd, [id]: amount } })); setName('Custom portfolio'); },
    run: () => { if (errors.length) return; setLastRun({ id: 'current', name: name.trim() || 'Custom portfolio', draft: structuredClone(draft) }); setNotice('Scenario calculated.'); },
    load,
    loadPreset: id => { const preset = presets.find(p => p.id === id); if (preset) load({ id: 'current', name: preset.name, draft: presetDraft(model, preset, Math.max(0, Math.min(model.maxBudgetUsd, draft.budgetUsd))) }); },
    save: () => {
      if (dirty || errors.length || !name.trim()) return;
      if (saved.length >= 12) { setNotice('You have 12 saved portfolios. Export or remove one before saving another.'); return; }
      const item: SavedScenario = { id: `saved-${Date.now()}-${saved.length}`, name: name.trim(), draft: structuredClone(lastRun.draft), createdAt: new Date().toISOString() };
      persist([...saved, item]); setCompareBudget(item.draft.budgetUsd); setSelected(ids => [...ids, item.id]);
    },
    remove: id => { const persisted = persist(saved.filter(s => s.id !== id)); setSelected(ids => ids.filter(s => s !== id)); if (persisted) setNotice('Portfolio removed from this browser.'); },
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useInvestment() { const value = useContext(Context); if (!value) throw Error('InvestmentProvider is required.'); return value; }
export { allocatedUsd };

export function exportScenario(scenario: SavedScenario) {
  const packet = scenarioPacket(model, scenario);
  const url = URL.createObjectURL(new Blob([JSON.stringify(packet, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `investment-${scenario.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
