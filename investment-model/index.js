/** Lean integration API. Monetary inputs are USD, engine allocations are USD thousands. */
import { VERSION, compare } from './engine.js';

export const INVESTMENT_IDS = ['projects', 'operating', 'convening', 'learning', 'participation', 'infrastructure'];
export const EXPORT_SCHEMA = 'functional-repertoire-investment-demo/1';
const canonical = value => Array.isArray(value) ? '[' + value.map(canonical).join(',') + ']' : value && typeof value === 'object' ? '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}' : JSON.stringify(value);
export const contextKey = config => canonical({ engineVersion: VERSION, modelId: config.id, modelVersion: config.version, territoryId: config.territoryId, source: config.source, currency: config.currency, settings: config.settings });

export function validateDraft(config, draft) {
  const errors = [];
  if (!draft || typeof draft !== 'object') return ['A scenario is required.'];
  if (typeof draft.budgetUsd !== 'number' || !Number.isFinite(draft.budgetUsd) || draft.budgetUsd < 0 || draft.budgetUsd > config.maxBudgetUsd) errors.push(`Budget must be between US$0 and US$${config.maxBudgetUsd.toLocaleString('en-US')}.`);
  if (!draft.allocationUsd || typeof draft.allocationUsd !== 'object' || Array.isArray(draft.allocationUsd)) return [...errors, 'All six allocations are required.'];
  for (const id of INVESTMENT_IDS) if (typeof draft.allocationUsd[id] !== 'number' || !Number.isFinite(draft.allocationUsd[id]) || draft.allocationUsd[id] < 0 || draft.allocationUsd[id] > config.maxBudgetUsd) errors.push(`Enter a valid non-negative allocation for ${id}.`);
  if (Object.keys(draft.allocationUsd).some(id => !INVESTMENT_IDS.includes(id))) errors.push('Unknown investment allocation.');
  if (!errors.length && allocatedUsd(draft) > draft.budgetUsd + .005) errors.push('Allocated funding exceeds the total budget. Reduce an allocation or increase the budget.');
  return errors;
}
export const allocatedUsd = draft => INVESTMENT_IDS.reduce((sum, id) => sum + (draft.allocationUsd[id] || 0), 0);

export function runScenario(config, draft) {
  if (config.engineVersion !== VERSION || config.schemaVersion !== 'functional-repertoire-investment-model/1') throw Error('Unsupported model configuration.');
  const errors = validateDraft(config, draft);
  if (errors.length) throw Error(errors.join(' '));
  return compare({ ...structuredClone(config.settings), currency: config.currency, allocation: Object.fromEntries(INVESTMENT_IDS.map(id => [id, draft.allocationUsd[id] / 1000])) });
}

export function presetDraft(config, preset, budgetUsd = config.defaultBudgetUsd) {
  const weights = INVESTMENT_IDS.map(id => preset.weights[id] || 0);
  if (weights.some(value => !Number.isFinite(value) || value < 0) || Math.abs(weights.reduce((a, b) => a + b, 0) - 1) > 1e-10) throw Error('Portfolio weights must sum to one.');
  const draft = { budgetUsd, allocationUsd: Object.fromEntries(INVESTMENT_IDS.map(id => [id, budgetUsd * (preset.weights[id] || 0)])) };
  const errors = validateDraft(config, draft);
  if (errors.length) throw Error(errors.join(' '));
  return draft;
}

export function scenarioPacket(config, { id, name, draft, createdAt }) {
  if (typeof id !== 'string' || !id || typeof name !== 'string' || !name.trim()) throw Error('A scenario needs an ID and a name.');
  const comparison = runScenario(config, draft);
  return { schemaVersion: EXPORT_SCHEMA, engineVersion: VERSION, contextKey: contextKey(config), model: structuredClone(config), scenario: { id, name: name.trim(), draft: structuredClone(draft), ...(createdAt ? { createdAt } : {}) }, results: { employment: comparison.employment } };
}

/** Saved/imported results are never trusted; only compatible inputs are retained. */
export function readScenario(config, packet) {
  if (!packet || packet.schemaVersion !== EXPORT_SCHEMA || packet.engineVersion !== VERSION || packet.contextKey !== contextKey(config)) throw Error('This scenario uses different model assumptions or a different territory.');
  const { id, name, draft, createdAt } = packet.scenario || {};
  if (typeof id !== 'string' || !id || typeof name !== 'string' || !name.trim()) throw Error('Invalid saved scenario.');
  const errors = validateDraft(config, draft);
  if (errors.length) throw Error(errors.join(' '));
  return { id, name: name.trim(), draft: structuredClone(draft), ...(typeof createdAt === 'string' ? { createdAt } : {}) };
}
