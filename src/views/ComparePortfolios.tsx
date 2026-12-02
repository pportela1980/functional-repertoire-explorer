import { useMemo } from 'react';
import { useApp } from '../state';
import { allocatedUsd, exportScenario, model, presets, useInvestment } from '../investment/state';
import { presetDraft, runScenario, type SavedScenario } from '../../investment-model/index.js';
import { AllocationBar, EmploymentChart, ModelNotes, UnconfiguredTerritory, money, number, signed } from '../investment/visuals';

const SAVED_COLORS=['#dafa62','#ff8f7a','#7fe5e6','#e2baff','#ffd49d','#cbd6ff'];
export default function ComparePortfolios() {
  const {territory,go}=useApp();
  const state=useInvestment();
  const {compareBudget,selected,setSelected,saved}=state;
  const validBudget=Number.isFinite(compareBudget)&&compareBudget>=0&&compareBudget<=model.maxBudgetUsd;
  const items=useMemo(()=>{
    if(!validBudget)return [];
    const builtIn=presets.map(p=>({scenario:{id:p.id,name:p.name,draft:presetDraft(model,p,compareBudget)} as SavedScenario,color:p.color,description:p.description,builtIn:true}));
    const compatible=saved.filter(s=>Math.abs(s.draft.budgetUsd-compareBudget)<.005).map((scenario,i)=>({scenario,color:SAVED_COLORS[i%SAVED_COLORS.length],description:'Your saved portfolio',builtIn:false}));
    return [...builtIn,...compatible].map(item=>({...item,result:runScenario(model,item.scenario.draft)}));
  },[compareBudget,saved,validBudget]);
  if(territory!==model.territoryId)return <UnconfiguredTerritory/>;
  const visible=items.filter(item=>selected.includes(item.scenario.id));
  const otherBudgets=saved.filter(s=>Math.abs(s.draft.budgetUsd-compareBudget)>=.005);
  const toggle=(id:string)=>setSelected(selected.includes(id)?selected.filter(i=>i!==id):[...selected,id]);
  const inspect=(scenario:SavedScenario)=>{state.load(scenario);go('investment');};
  return <section className="view investment-view" aria-label="Compare portfolios">
    <header className="view-head"><div><span className="investment-tag">Same budget, same assumptions</span><h2>Compare portfolios</h2><p className="lede">Different allocations. One common starting repertoire. Follow employment through funding and beyond.</p></div><button onClick={()=>go('investment')}>Design a portfolio</button></header>
    <div className="investment-compare-toolbar"><label className="investment-field">Budget per portfolio (USD)<input id="comparison-budget" type="number" min="0" max={model.maxBudgetUsd} step="10000" value={compareBudget} onChange={e=>state.setCompareBudget(Number(e.target.value))}/></label><p>Funding months <b>1–18</b><br/>Follow-up to <b>month 30</b></p><button onClick={()=>setSelected(items.map(i=>i.scenario.id))}>Select all</button><button onClick={()=>setSelected([])}>Clear selection</button></div>
    {!validBudget&&<p role="alert" className="investment-error">Enter a budget from US$0 to US$1,000,000.</p>}
    <div className="investment-compare-chips" aria-label="Portfolios to compare">{items.map(item=><label key={item.scenario.id} className={selected.includes(item.scenario.id)?'selected':''} style={{['--portfolio-color' as string]:item.color}}><input type="checkbox" checked={selected.includes(item.scenario.id)} onChange={()=>toggle(item.scenario.id)}/><span className="investment-swatch" style={{background:item.color}}/>{item.scenario.name}</label>)}</div>
    {validBudget && <div className="investment-card">{visible.length?<EmploymentChart series={visible.map(i=>({id:i.scenario.id,name:i.scenario.name,color:i.color,history:i.result.scenario.history}))} reference={items[0].result.reference.history}/>:<p className="investment-empty-selection">Select at least one portfolio to see its trajectory.</p>}</div>}
    {visible.length>0&&<div className="investment-table-scroll"><table className="investment-table"><caption>Employment under the same model assumptions and budget ceiling</caption><thead><tr><th>Portfolio and allocation</th><th>Average additional employment<small>FTE during months 1–18</small></th><th>At funding end<small>Total FTE, month 18</small></th><th>12 months later<small>Total FTE, month 30</small></th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map(item=><tr key={item.scenario.id}><th><span className="investment-table-name" style={{color:item.color}}>{item.scenario.name}</span><AllocationBar scenario={item.scenario}/><details><summary>Allocation</summary><ul>{model.settings.interventions.filter(i=>item.scenario.draft.allocationUsd[i.id]>0).map(i=><li key={i.id}>{i.name}: {money(item.scenario.draft.allocationUsd[i.id])}</li>)}</ul>{allocatedUsd(item.scenario.draft)<compareBudget&&<p>{money(compareBudget-allocatedUsd(item.scenario.draft))} unallocated</p>}</details></th><td>{signed(item.result.employment.averageAdditionalEmployment)}</td><td>{number(item.result.employment.employmentAtFundingEnd)}</td><td>{number(item.result.employment.employmentAfterFunding)}</td><td><button onClick={()=>inspect(item.scenario)}>Inspect</button><button onClick={()=>exportScenario(item.scenario)} aria-label={`Export ${item.scenario.name}`}>Export</button>{!item.builtIn&&<button onClick={()=>state.remove(item.scenario.id)} aria-label={`Remove ${item.scenario.name}`}>Remove</button>}</td></tr>)}</tbody></table></div>}
    <p className="investment-caption">Additional employment compares each funded trajectory with the same model without new funding. The month-18 and month-30 columns show total employment volumes. All examples are recomputed by the engine.</p>
    {otherBudgets.length>0&&<details className="investment-notes"><summary>Saved portfolios at other budgets ({otherBudgets.length})</summary><div>{otherBudgets.map(s=><p key={s.id}>{s.name}, {money(s.draft.budgetUsd)} <button onClick={()=>{state.setCompareBudget(s.draft.budgetUsd);setSelected([...presets.map(p=>p.id),s.id]);}}>Compare at this budget</button><button onClick={()=>inspect(s)}>Inspect</button></p>)}</div></details>}
    {state.notice&&<p role="status" className="investment-notice">{state.notice}</p>}
    <ModelNotes/>
  </section>;
}
