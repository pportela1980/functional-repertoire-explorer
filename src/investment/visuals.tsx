import { useApp } from '../state';
import { FUNCTION_COLORS, functions } from '../data/model';
import { model } from './state';
import type { Comparison, Employment, Frame, FunctionId, SavedScenario } from '../../investment-model/index.js';

export const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
export const number = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const signed = (value: number) => (value > 0 ? '+' : '') + number(value);
export const FN_IDS: FunctionId[] = ['mobilisation', 'knowledge', 'coordination', 'support'];
export const SHORT_NAMES: Record<FunctionId, string> = { mobilisation: 'Mobilisation', knowledge: 'Knowledge recombination', coordination: 'Coordination', support: 'Mutual support' };

export function UnconfiguredTerritory() {
  const { switchTerritory, go } = useApp();
  return <section className="view investment-view"><div className="investment-empty"><span className="investment-tag">Investment lab</span><h2>A numerical model has not been configured for Urdaibai.</h2><p>The listening and functional repertoire remain available. The investment demonstration currently uses a separate, illustrative Necoclí model.</p><div className="row-actions"><button className="investment-primary" onClick={() => switchTerritory('necocli')}>Open the Necoclí model</button><button onClick={() => go('repertoire')}>Explore this repertoire</button></div></div></section>;
}

export function Outcomes({ employment }: { employment: Employment }) {
  return <div className="investment-outcomes" aria-label="Employment outcomes">
    <div><span>Average additional employment</span><strong>{signed(employment.averageAdditionalEmployment)}</strong><small>FTE above no new funding, averaged over months 1–18</small></div>
    <div><span>At funding end</span><strong>{number(employment.employmentAtFundingEnd)}</strong><small>Total FTE at month 18</small></div>
    <div><span>12 months after funding</span><strong>{number(employment.employmentAfterFunding)}</strong><small>Total FTE at month 30</small></div>
  </div>;
}

const ANCHORS: Record<FunctionId, [number, number]> = { mobilisation: [130, 80], knowledge: [590, 80], coordination: [590, 280], support: [130, 280] };
const pairs = FN_IDS.flatMap((a, i) => FN_IDS.slice(i + 1).map(b => ({ a, b, id: `${a}|${b}` })));
export function RepertoireState({ frame }: { frame: Frame }) {
  const { go } = useApp();
  return <div className="investment-repertoire">
    <svg viewBox="0 0 720 380" role="img" aria-label={`Hypothetical functional capacities and articulation at month ${frame.month}`}>
      <title>Four functional capacity indices, month {frame.month}</title>
      <desc>Values range from zero to one. They are hypothetical model states, independent of recorded episode counts.</desc>
      {pairs.map((edge, i) => {
        const [x1, y1] = ANCHORS[edge.a], [x2, y2] = ANCHORS[edge.b], value = frame.links[edge.id];
        const t = i === 1 ? .38 : i === 4 ? .62 : .5;
        return <g key={edge.id}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7894a4" strokeWidth={1 + value * 7} opacity={.3 + value * .5} className="investment-morph"/><g transform={`translate(${x1 + (x2-x1)*t},${y1 + (y2-y1)*t})`}><circle r="15" fill="#101c29" stroke="#5d788a"/><text textAnchor="middle" dominantBaseline="central" fill="#f4f5f0" fontSize="12">{value.toFixed(2)}</text></g></g>;
      })}
      {FN_IDS.map(id => { const [x,y] = ANCHORS[id]; return <g key={id} transform={`translate(${x},${y})`}><circle r={22 + frame.capacities[id] * 24} fill={FUNCTION_COLORS[id]} stroke="#101c29" strokeWidth="2" className="investment-morph"/><circle r={22 + model.settings.profile.capacities[id] * 24} fill="none" stroke="#f4f5f0" strokeWidth="1.5" opacity=".65" strokeDasharray="4 5"/><text textAnchor="middle" dominantBaseline="central" fill="#101c29" fontSize="19" fontWeight="700">{frame.capacities[id].toFixed(2)}</text><text textAnchor="middle" y="64" fill="#f4f5f0" fontSize="16" fontWeight="600">{SHORT_NAMES[id]}</text></g>; })}
    </svg>
    <div className="investment-function-links">{functions.map(f => <button key={f.id} onClick={() => go('repertoire', { fn: f.id, selection: null })} style={{ color: FUNCTION_COLORS[f.id] }}>{f.label}: read the episodes</button>)}</div>
    <p className="investment-caption">Model indices, 0–1. Dashed circles show the starting hypothesis. Open a function to return to the documentary reading.</p>
  </div>;
}

export interface PlotSeries { id: string; name: string; color: string; history: Frame[] }
export function EmploymentChart({ series, reference, month }: { series: PlotSeries[]; reference: Frame[]; month?: number }) {
  const left=64, right=976, top=42, bottom=280, max=model.chartMaxFTE;
  const x = (n: number) => left + n/30*(right-left), y = (n: number) => bottom-Math.max(0,Math.min(max,n))/max*(bottom-top);
  const path = (history: Frame[]) => history.map((h,i) => `${i?'L':'M'}${x(h.month)},${y(h.jobs)}`).join(' ');
  const clipped = series.some(s => s.history.some(h => h.jobs > max || h.jobs < 0));
  return <div className="investment-chart-block"><div className="investment-chart-scroll"><svg viewBox="0 0 1000 330" role="img" aria-label={`Employment trajectories, months 0 to 30. Fixed axis from 0 to ${max} full-time equivalents.`}>
    <title>Employment supported by modelled activity</title><desc>Funding ends at month 18; the shaded area follows 12 months without new funding. The dashed grey line is the same model with zero new allocation.</desc>
    <rect x={x(18)} y={top} width={right-x(18)} height={bottom-top} fill="#9cedd8" opacity=".045"/>
    {[0,15,30,45,60].map(n => <g key={n}><line x1={left} x2={right} y1={y(n)} y2={y(n)} stroke="#35495c"/><text x={left-12} y={y(n)+5} textAnchor="end" fill="#bac8d5" fontSize="16">{n}</text></g>)}
    {[0,6,12,18,24,30].map(n => <text key={n} x={x(n)} y="309" textAnchor="middle" fill="#bac8d5" fontSize="16">{n===0?'Month 0':n}</text>)}
    <text x={left} y="23" fill="#bac8d5" fontSize="15">FTE</text><line x1={x(18)} x2={x(18)} y1={top} y2={bottom} stroke="#9cedd8" strokeDasharray="5 5"/><text x={x(18)+10} y="23" fill="#9cedd8" fontSize="15">Funding ends, month 18</text>
    <path d={path(reference)} fill="none" stroke="#9aaaba" strokeWidth="2.5" strokeDasharray="7 6"><title>No new funding</title></path>
    {series.map((s,i) => <g key={s.id}><path d={path(s.history)} fill="none" stroke={s.color} strokeWidth="3" strokeDasharray={i>4?'10 3':undefined}><title>{s.name}</title></path>{[18,30].map(m => <circle key={m} cx={x(m)} cy={y(s.history[m].jobs)} r="4" fill={s.color}><title>{s.name}, month {m}: {number(s.history[m].jobs)} FTE</title></circle>)}</g>)}
    {month!==undefined && <line x1={x(month)} x2={x(month)} y1={top} y2={bottom} stroke="#f4f5f0" opacity=".35" strokeDasharray="2 4"/>}
  </svg></div>{clipped && <p role="status">A trajectory exceeds the fixed chart axis; the numerical results retain its full value.</p>}<p className="investment-caption">Full-time-equivalent employment (FTE), not distinct people. The same 0–60 scale is used for every portfolio.</p></div>;
}

export function ModelNotes() {
  return <details className="investment-notes"><summary>Model assumptions</summary><div>
    <p>One fixed model: joint activation of three responses requiring all four functions. Funding runs over months 1–18; follow-up ends at month 30. Capacity gains, articulation, practice, delays and decay shape the trajectory.</p>
    <p>The numerical starting profile, funding effects and economic bridge are illustrative assumptions, separate from the documentary episode counts. Revenue = US$150,000 × delivery × collective response. Employment is supported by 30% of that revenue at US$800 per FTE per month, with gradual adjustment.</p>
    <p>The reference uses the same assumptions and zero new funding. Its employment can decline. Post-funding employment depends on continuing modelled revenue; it is not a guarantee or tracking of the same workers.</p>
    <p>Model {model.version}; engine {model.engineVersion}. Results are calculated deterministically. Numerical assumptions remain separate from the documentary readings.</p>
  </div></details>;
}

export function AllocationBar({ scenario }: { scenario: SavedScenario }) {
  const colors=['#f2b56b','#ee9fc6','#9cedd8','#8dd5ee','#ff8f7a','#b8a4ff'];
  return <div className="investment-allocation-bar" aria-label="Portfolio allocation">{model.settings.interventions.map((use,i) => <span key={use.id} style={{ width:`${scenario.draft.budgetUsd>0?scenario.draft.allocationUsd[use.id]/scenario.draft.budgetUsd*100:0}%`, background:colors[i] }} title={`${use.name}: ${money(scenario.draft.allocationUsd[use.id])}`}/>)}</div>;
}

export function Mechanism({ comparison, month }: { comparison: Comparison; month: number }) {
  const f=comparison.scenario.history[month];
  return <details className="investment-notes"><summary>Follow this month's mechanism</summary><div><p>Month {month}. Collective response: {f.response.toFixed(3)}. Delivery: {f.delivery.toFixed(3)}.</p><p>Monthly activity revenue: {money(f.revenue)}. Available for employment: {money(f.revenue*model.settings.economy.margin)}. Employment supported by that revenue: {number(f.targetJobs)} FTE. Employment after gradual adjustment: {number(f.jobs)} FTE.</p><p>Disbursements end at month 18. Effects of prior spending can arrive through month 21; afterwards, practice, decay and continuing activity explain the trajectory.</p></div></details>;
}
