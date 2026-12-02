export type FunctionId = 'mobilisation' | 'knowledge' | 'coordination' | 'support';
export type InvestmentId = 'projects' | 'operating' | 'convening' | 'learning' | 'participation' | 'infrastructure';
export type Allocation = Record<InvestmentId, number>;
export interface Draft { budgetUsd: number; allocationUsd: Allocation }
export interface Investment { id: InvestmentId; name: string; description: string; mechanism: string; lag: number; functionEffects: number[]; linkEffects: number[]; delivery: number; retention: number; episodes: string[] }
export interface Frame { month: number; capacities: Record<FunctionId, number>; links: Record<string, number>; response: number; functional: number; articulation: number; delivery: number; jobs: number; revenue: number; targetJobs: number; spent: number; configurations?: {id: string; label: string; weight: number; activation: number; bottleneck: number; contribution: number}[] }
export interface Employment { averageAdditionalEmployment: number; averageEmployment: number; employmentAtFundingEnd: number; additionalEmploymentAtFundingEnd: number; employmentAfterFunding: number; additionalEmploymentAfterFunding: number; employmentRetainedRatio: number | null; fundingStartMonth: number; fundingEndMonth: number; followUpMonth: number; fundingMonths: number; followUpMonths: number }
export interface ModelConfiguration {
  schemaVersion: string; id: string; version: string; engineVersion: string; territoryId: string; name: string; status: string;
  source: {repository: string; revision: string; territoryId: string; episodeIds: string[]; meaning: string};
  currency: 'USD'; defaultBudgetUsd: number; maxBudgetUsd: number; chartMaxFTE: number;
  settings: {profile: {capacities: Record<FunctionId, number>; links: Record<string, number>; notes: Record<FunctionId, string>}; economy: {potentialRevenue: number; margin: number; jobCost: number; initialJobs: number; initialDelivery: number; hiringLag: number; capacityDecay: number; linkDecay: number; deliveryDecay: number; learningByDoing: number}; interventions: Investment[]; responseModel: {id: string; cesRho: number; configurationReinforcement: number; configurationDecay: number; configurations: {id: string; label: string; weight: number; initialActivation: number; requirements: Record<FunctionId, number>}[]}; start: number; duration: number; horizon: number; scenario: string};
}
export interface Comparison { scenario: {history: Frame[]; final: Frame; cost: number}; reference: {history: Frame[]; final: Frame}; employment: Employment }
export interface Preset { id: string; name: string; description: string; color: string; weights: Partial<Record<InvestmentId, number>> }
export interface SavedScenario { id: string; name: string; draft: Draft; createdAt?: string }
export interface ScenarioPacket { schemaVersion: string; engineVersion: string; contextKey: string; model: ModelConfiguration; scenario: SavedScenario; results: {employment: Employment} }
export const INVESTMENT_IDS: InvestmentId[];
export const EXPORT_SCHEMA: string;
export function allocatedUsd(draft: Draft): number;
export function contextKey(config: ModelConfiguration): string;
export function validateDraft(config: ModelConfiguration, draft: Draft): string[];
export function runScenario(config: ModelConfiguration, draft: Draft): Comparison;
export function presetDraft(config: ModelConfiguration, preset: Preset, budgetUsd?: number): Draft;
export function scenarioPacket(config: ModelConfiguration, scenario: SavedScenario): ScenarioPacket;
export function readScenario(config: ModelConfiguration, packet: unknown): SavedScenario;
