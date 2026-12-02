/* Four-function hypothetical dynamics. Deterministic, no LLM or remote solver. */
import {normalizeResponseModel,evaluateResponse,initialConfigurationState,advanceConfigurationState} from './response-models.js';
import {employmentSummary,withEmploymentFollowUp} from './employment-outcomes.js';
export {employmentSummary,withEmploymentFollowUp} from './employment-outcomes.js';
export const VERSION='3.2.0';
export const FIDS=['mobilisation','knowledge','coordination','support'];
export const FUNCTIONS=[{id:'mobilisation',label:'Mobilisation',color:'#f2b56b'},{id:'knowledge',label:'Knowledge recombination',color:'#8dd5ee'},{id:'coordination',label:'Coordination',color:'#9cedd8'},{id:'support',label:'Mutual support',color:'#ee9fc6'}];
export const PAIRS=FIDS.flatMap((a,i)=>FIDS.slice(i+1).map(b=>({id:a+'|'+b,a,b})));
export const DEFAULT_PROFILE={capacities:{mobilisation:.6,knowledge:.7,coordination:.3,support:.2},links:{'mobilisation|knowledge':.6,'mobilisation|coordination':.45,'mobilisation|support':.35,'knowledge|coordination':.5,'knowledge|support':.3,'coordination|support':.4},notes:{mobilisation:'Synthetic starting assumption; the reading includes pooling resources and convening, but does not measure capacity.',knowledge:'Synthetic starting assumption; technical, cultural and market knowledge appears in the reading, including unresolved gaps.',coordination:'Synthetic starting assumption; several episodes describe articulation needs. The episode count is not a coordination score.',support:'Synthetic starting assumption; one curated episode is read through mutual support. Sparse documentation does not establish low real-world capacity.'}};
export const DEFAULT_ECONOMY={potentialRevenue:150000,margin:.3,jobCost:800,initialJobs:8,initialDelivery:.6,hiringLag:3,capacityDecay:.01,linkDecay:.008,deliveryDecay:.006,learningByDoing:.006};
export const INVESTMENTS=[
 {id:'projects',name:'Project delivery',description:'Finance initiative activities and the work of bringing people into action.',lag:1,functionEffects:[.025,0,.005,0],linkEffects:[0,.01,0,0,0,0],delivery:.09,retention:0,episodes:['ep-purchases','ep-routes'],mechanism:'Develops mobilisation and productive delivery capacity; a small effect on mobilisation–coordination articulation.'},
 {id:'operating',name:'General operating support',description:'Maintain teams, availability and organisational continuity.',lag:0,functionEffects:[.008,.005,.008,.008],linkEffects:[0,0,0,0,0,0],delivery:.015,retention:.7,episodes:['ep-vitrina','ep-milk'],mechanism:'Reduces functional and relational decay; small capacity development and delivery effects. This grant use is a fictional spending scenario, not an instruction to a real unrestricted grantee.'},
 {id:'convening',name:'Coordination & working encounters',description:'Fund facilitation, shared decisions, meetings and sustained joint work.',lag:2,functionEffects:[.005,.005,.06,0],linkEffects:[.02,.06,.02,.06,.01,.03],delivery:0,retention:0,episodes:['ep-mesa','ep-buyers','ep-tourism-table'],mechanism:'Builds coordination and articulation between functions, with a two-month delay.'},
 {id:'learning',name:'Learning & external expertise',description:'Training, peer exchange and specialist advice.',lag:3,functionEffects:[0,.07,.005,0],linkEffects:[.035,0,0,.025,.01,0],delivery:0,retention:0,episodes:['ep-milk','ep-lab','ep-sabores'],mechanism:'Builds knowledge recombination and its mobilisation/coordination connections, with a three-month delay.'},
 {id:'participation',name:'Participation & mutual support',description:'Travel, care cover, paid participation time and practical assistance.',lag:1,functionEffects:[.025,0,.005,.075],linkEffects:[0,0,.055,0,.02,.055],delivery:0,retention:0,episodes:['ep-fund'],mechanism:'Builds mutual support, mobilisation and support connections. The investment effect is a modeller hypothesis, not an effect measured in the fund episode.'},
 {id:'infrastructure',name:'Shared infrastructure',description:'Equipment, working spaces and shared operating tools.',lag:2,functionEffects:[.008,.003,.008,.005],linkEffects:[0,.012,0,.012,0,.012],delivery:.11,retention:0,episodes:['ep-fund','ep-vitrina','ep-routes'],mechanism:'Builds material delivery capacity and, more modestly, shared working conditions.'}
];
export const DEFAULT_ALLOCATION={projects:15,operating:10,convening:15,learning:5,participation:10,infrastructure:5};
export const SCENARIOS={ordinary:'Steady demand',demand:'Demand falls at month 12',coordination:'Coordination disruption at month 12'};
export const clamp=x=>Math.max(0,Math.min(1,x));
const finite=(x,name,min=0,max=Infinity)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw Error('Invalid '+name);return x};
export function validateInterventions(items){if(!Array.isArray(items)||items.length!==6)throw Error('Expected six investment assumptions');const map=new Map();for(const item of items){if(!INVESTMENTS.some(p=>p.id===item.id)||map.has(item.id))throw Error('Invalid investment ID');if(!Number.isInteger(item.lag)||item.lag<0||item.lag>24)throw Error('Invalid effect delay');for(const [key,n]of [['functionEffects',4],['linkEffects',6]]){if(!Array.isArray(item[key])||item[key].length!==n)throw Error('Invalid '+key);item[key].forEach(v=>finite(v,key,-1,1));}finite(item.delivery,'delivery effect',-1,1);finite(item.retention,'retention effect',0,1);map.set(item.id,{id:item.id,lag:item.lag,functionEffects:[...item.functionEffects],linkEffects:[...item.linkEffects],delivery:item.delivery,retention:item.retention});}return INVESTMENTS.map(p=>({...p,...map.get(p.id)}));}
export const totalCost=allocation=>INVESTMENTS.reduce((sum,p)=>sum+(allocation[p.id]||0),0);
export function evidenceProjection(source){
 if(!source||!Array.isArray(source.episodes))throw Error('A repertoire source needs an episodes array');
 const ids=new Set(),counts=Object.fromEntries(FIDS.map(f=>[f,0]));
 for(const e of source.episodes){if(!e.id||ids.has(e.id))throw Error('Duplicate or missing episode ID');ids.add(e.id);if(!Array.isArray(e.functionalReadings))throw Error('Episode has no functional readings');const fs=[...new Set(e.functionalReadings.map(r=>r.functionId))];if(fs.some(f=>!FIDS.includes(f)))throw Error('Unknown functional category');fs.forEach(f=>counts[f]++);}
 const links=Object.fromEntries(PAIRS.map(p=>[p.id,source.episodes.filter(e=>{const fs=e.functionalReadings.map(r=>r.functionId);return fs.includes(p.a)&&fs.includes(p.b)}).length]));
 return {counts,links,episodeIds:[...ids]};
}
export function validateProfile(profile){for(const f of FIDS)finite(profile.capacities[f],f,0,1);for(const p of PAIRS)finite(profile.links[p.id],p.id,0,1);return profile;}
export function responseState(capacities,links,responseModel,configurationState){validateProfile({capacities,links});return evaluateResponse(capacities,links,normalizeResponseModel(responseModel),configurationState);}
export function simulate(options={}){
 const profile=structuredClone(options.profile||DEFAULT_PROFILE),economy={...DEFAULT_ECONOMY,...options.economy},allocation=Object.fromEntries(INVESTMENTS.map(p=>[p.id,options.allocation?.[p.id]||0]));
 const interventions=validateInterventions(options.interventions||INVESTMENTS),responseModel=normalizeResponseModel(options.responseModel);
 const currency=options.currency??'EUR';if(!['EUR','USD'].includes(currency))throw Error('Use EUR or USD for the model currency');
 validateProfile(profile);for(const p of INVESTMENTS)finite(allocation[p.id],p.name,0,1000);
 const horizon=options.horizon??24,start=options.start??0,duration=options.duration??18,scenario=options.scenario||'ordinary';
 if(!Number.isInteger(horizon)||horizon<1||horizon>60||!Number.isInteger(start)||start<0||start>=horizon||!Number.isInteger(duration)||duration<1||start+duration>horizon)throw Error('Invalid funding calendar');
 if(!Object.hasOwn(SCENARIOS,scenario))throw Error('Unknown scenario');
 finite(economy.potentialRevenue,'potential revenue',0,1e8);finite(economy.margin,'margin',0,1);finite(economy.jobCost,'job cost',1,1e6);finite(economy.initialJobs,'initial jobs',0,1e5);finite(economy.initialDelivery,'initial delivery',0,1);finite(economy.hiringLag,'hiring lag',1,60);finite(economy.capacityDecay,'capacity decay',0,1);finite(economy.linkDecay,'link decay',0,1);finite(economy.deliveryDecay,'delivery decay',0,1);finite(economy.learningByDoing,'learning by doing',0,1);
 let capacities={...profile.capacities},links={...profile.links},delivery=economy.initialDelivery,jobs=economy.initialJobs,cumulativeJobs=0,spent=0,configurationState=initialConfigurationState(responseModel);
 const currentResponse=()=>evaluateResponse(capacities,links,responseModel,configurationState);
 const history=[];
 function record(month,details={}){const r=currentResponse(),demand=economy.potentialRevenue*(scenario==='demand'&&month>=12?.65:1),revenue=demand*delivery*r.response,targetJobs=revenue*economy.margin/economy.jobCost;return {month,capacities:{...capacities},links:{...links},...r,delivery,jobs,revenue,targetJobs,spent,cumulativeJobs,...details};}
 history.push(record(0));
 for(let month=1;month<=horizon;month++){
  const t=month-1,previous=currentResponse();const doses=Object.fromEntries(interventions.map(p=>{const spendMonth=t-p.lag;return [p.id,spendMonth>=start&&spendMonth<start+duration?allocation[p.id]/duration:0]}));
  const spendNow=t>=start&&t<start+duration?totalCost(allocation)/duration:0;spent+=spendNow;
  const retention=1-interventions.find(p=>p.id==='operating').retention*doses.operating/(1+doses.operating);
  const gains=Object.fromEntries(FIDS.map((f,i)=>[f,interventions.reduce((s,p)=>s+doses[p.id]*p.functionEffects[i],0)]));
  const linkGains=Object.fromEntries(PAIRS.map((pair,i)=>[pair.id,interventions.reduce((s,p)=>s+doses[p.id]*p.linkEffects[i],0)]));
  if(responseModel.id==='configurations')configurationState=advanceConfigurationState(configurationState,capacities,links,linkGains,retention,responseModel);
  for(const f of FIDS)capacities[f]=clamp(capacities[f]+(gains[f]+economy.learningByDoing*previous.response)*(1-capacities[f])-economy.capacityDecay*retention*capacities[f]);
  for(const p of PAIRS)links[p.id]=clamp(links[p.id]+(linkGains[p.id]+economy.learningByDoing*.5*previous.response)*(1-links[p.id])-economy.linkDecay*retention*links[p.id]);
  delivery=clamp(delivery+interventions.reduce((s,p)=>s+doses[p.id]*p.delivery,0)*(1-delivery)-economy.deliveryDecay*delivery);
  let disrupted=false;if(scenario==='coordination'&&month===12){capacities.coordination*=.6;for(const p of PAIRS)if(p.a==='coordination'||p.b==='coordination')links[p.id]*=.75;disrupted=true;}
  const frame=record(month);jobs=jobs+(frame.targetJobs-jobs)/economy.hiringLag;cumulativeJobs+=jobs;
  history.push(record(month,{spendNow,doses,gains,linkGains,retention,disrupted}));
 }
 return {version:VERSION,settings:{profile,economy,allocation,horizon,start,duration,scenario,interventions,responseModel,currency},cost:totalCost(allocation),history,final:history.at(-1),jobMonths:cumulativeJobs};
}
export function compare(options){const scenario=simulate(options),reference=simulate({...options,allocation:{}});return {scenario,reference,additionalFinalJobs:scenario.final.jobs-reference.final.jobs,additionalJobMonths:scenario.jobMonths-reference.jobMonths,employment:employmentSummary(scenario,reference)};}
export function settingsFromExperiment(packet){
 const legacy=packet?.schemaVersion==='functional-repertoire-investment/2'&&packet.engineVersion==='2.0.0';
 const version3=packet?.schemaVersion==='functional-repertoire-investment/3'&&packet.engineVersion==='3.0.0';
 const version31=packet?.schemaVersion==='functional-repertoire-investment/3'&&packet.engineVersion==='3.1.0';
 const current=packet?.schemaVersion==='functional-repertoire-investment/3'&&packet.engineVersion===VERSION;
 if(!legacy&&!version3&&!version31&&!current)throw Error('Use a version-2 or version-3 investment export.');
 const settings=structuredClone(packet.settings);
 if(!settings||typeof settings!=='object')throw Error('Missing experiment settings');
 if(legacy)settings.responseModel=normalizeResponseModel({id:'original'});
 else if(!settings.responseModel)throw Error('The saved experiment must specify its response equation');
 if(legacy||version3)settings.currency='EUR';
 else if(!settings.currency)throw Error('The saved experiment must specify its model currency');
 return simulate(settings).settings;
}
export function allocationsForBudget(budget,slices=5){finite(budget,'budget',0,1000);if(!Number.isInteger(slices)||slices<1||slices>8)throw Error('Invalid search grid');const out=[];function visit(index,left,current){if(index===INVESTMENTS.length-1){out.push({...current,[INVESTMENTS[index].id]:left*budget/slices});return;}for(let n=0;n<=left;n++)visit(index+1,left-n,{...current,[INVESTMENTS[index].id]:n*budget/slices});}visit(0,slices,{});return out;}
export function search(options,budget,objective='final'){
 if(!['final','cumulative','average','sustained'].includes(objective))throw Error('Unknown search objective');
 if(['average','sustained'].includes(objective)){
  const common=withEmploymentFollowUp(options),reference=simulate({...common,allocation:{}}),candidates=allocationsForBudget(budget).map(allocation=>simulate({...common,allocation}));
  const outcomes=new Map(candidates.map(candidate=>[candidate,employmentSummary(candidate,reference)]));
  const primary=r=>objective==='average'?outcomes.get(r).averageAdditionalEmployment:outcomes.get(r).additionalEmploymentAfterFunding;
  const secondary=r=>objective==='average'?outcomes.get(r).additionalEmploymentAfterFunding:outcomes.get(r).averageAdditionalEmployment;
  candidates.sort((a,b)=>primary(b)-primary(a)||secondary(b)-secondary(a)||JSON.stringify(a.settings.allocation).localeCompare(JSON.stringify(b.settings.allocation)));
  return {best:candidates[0],evaluated:candidates.length,objective,step:budget/5,top:candidates.slice(0,3),employment:outcomes.get(candidates[0])};
 }
 const candidates=allocationsForBudget(budget).map(allocation=>simulate({...options,allocation}));
 candidates.sort((a,b)=>{const first=objective==='final'?b.final.jobs-a.final.jobs:b.jobMonths-a.jobMonths;const second=objective==='final'?b.jobMonths-a.jobMonths:b.final.jobs-a.final.jobs;return first||second||JSON.stringify(a.settings.allocation).localeCompare(JSON.stringify(b.settings.allocation));});
 return {best:candidates[0],evaluated:candidates.length,objective,step:budget/5,top:candidates.slice(0,3)};
}
