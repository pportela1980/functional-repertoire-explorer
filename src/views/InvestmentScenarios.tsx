import { useEffect } from 'react';
import { useApp } from '../state';
import { allocatedUsd, exportScenario, model, presets, useInvestment } from '../investment/state';
import { EmploymentChart, Mechanism, ModelNotes, Outcomes, RepertoireState, UnconfiguredTerritory, money, number } from '../investment/visuals';

export default function InvestmentScenarios() {
  const { territory, go } = useApp();
  const state = useInvestment();
  const { draft, lastRun, comparison, month, setMonth, playing, setPlaying, dirty, errors } = state;
  useEffect(() => () => setPlaying(false), [setPlaying]);
  if (territory !== model.territoryId) return <UnconfiguredTerritory />;
  const allocated = allocatedUsd(draft), frame=comparison.scenario.history[month];
  const preset = presets.find(p => p.name===lastRun.name)?.id || '';
  return <section className="view investment-view" aria-label="Investment scenarios">
    <header className="view-head"><div><span className="investment-tag">Illustrative investment model</span><h2>Investment scenarios</h2><p className="lede">Distribute funding. Explore how the four functions, their articulation and employment could evolve.</p></div><button onClick={() => go('compare')}>Compare portfolios</button></header>
    <div className="investment-layout">
      <div className="investment-card investment-inputs">
        <h3>Allocate your portfolio</h3>
        <label className="investment-field">Total budget (USD)<input id="investment-budget" type="number" min="0" max={model.maxBudgetUsd} step="10000" value={draft.budgetUsd} onChange={e => state.setBudget(Number(e.target.value))}/></label>
        <p className="investment-caption">Changing the budget keeps the allocation shares.</p>
        <label className="investment-field">Start from an example<select value={dirty?'':preset} onChange={e => state.loadPreset(e.target.value)}><option value="" disabled>Custom allocation</option>{presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <div className="investment-allocations">{model.settings.interventions.map(use => <div key={use.id} className="investment-allocation">
          <label htmlFor={`investment-${use.id}`}>{use.name}<span>{draft.budgetUsd>0?Math.round(draft.allocationUsd[use.id]/draft.budgetUsd*100):0}%</span></label>
          <input id={`investment-${use.id}`} type="number" min="0" max={draft.budgetUsd} step="10000" value={Number.isFinite(draft.allocationUsd[use.id])?Math.round(draft.allocationUsd[use.id]*100)/100:''} onChange={e => state.setAmount(use.id,Number(e.target.value))}/>
        </div>)}</div>
        <p className="investment-budget-status">{money(allocated)} allocated<span>{money(draft.budgetUsd-allocated)} available</span></p>
        {errors.length>0 && <div role="alert" className="investment-error">{errors.map(error=><p key={error}>{error}</p>)}</div>}
        <button className="investment-primary investment-run" disabled={errors.length>0} onClick={state.run}>Run scenario</button>
        <p className="investment-caption">18 months of funding. 12 months of follow-up. One fixed model.</p>
      </div>
      <div className="investment-card investment-evolution">
        <div className="investment-card-heading"><div><h3>{lastRun.name}</h3><p className="investment-caption">{money(allocatedUsd(lastRun.draft))} invested of a {money(lastRun.draft.budgetUsd)} budget</p></div><span className="investment-phase">{month===0?'Starting hypothesis':month<=18?'During funding':'After funding'}</span></div>
        {dirty && <p role="status" className="investment-pending">Allocation changed. Results below show the last run; run the scenario to update them.</p>}
        <div className="investment-month"><label htmlFor="investment-month">Inspect month <b>{month}</b></label><input id="investment-month" type="range" min="0" max="30" step="1" value={month} onChange={e => {setPlaying(false);setMonth(Number(e.target.value));}}/><button aria-pressed={playing} onClick={()=>{if(!playing&&month===30)setMonth(0);setPlaying(!playing);}}>{playing?'Pause':'Play'}</button></div>
        <RepertoireState frame={frame}/>
        <div className="investment-month-state"><span>Collective response <b>{frame.response.toFixed(2)}</b></span><span>Employment at month {month} <b>{number(frame.jobs)} FTE</b></span></div>
        <Outcomes employment={comparison.employment}/>
      </div>
    </div>
    <div className="investment-card"><div className="investment-card-heading"><h3>Employment during and after funding</h3><div className="investment-plot-legend"><span style={{color:'#9cedd8'}}>Portfolio</span><span>No new funding, dashed</span></div></div><EmploymentChart series={[{id:'current',name:lastRun.name,color:'#9cedd8',history:comparison.scenario.history}]} reference={comparison.reference.history} month={month}/><Mechanism comparison={comparison} month={month}/></div>
    <div className="investment-save"><label className="investment-field">Portfolio name<input maxLength={100} value={state.name} onChange={e=>state.setName(e.target.value)}/></label><button className="investment-primary" disabled={dirty||errors.length>0||!state.name.trim()} onClick={()=>{state.save();go('compare');}}>Save and compare</button><button disabled={dirty||errors.length>0} onClick={()=>exportScenario({...lastRun,name:state.name.trim()||lastRun.name})}>Export scenario JSON</button></div>
    {state.notice && <p role="status" className="investment-notice">{state.notice}</p>}
    <ModelNotes/>
  </section>;
}
