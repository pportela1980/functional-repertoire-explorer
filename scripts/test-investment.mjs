import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {allocatedUsd,contextKey,presetDraft,readScenario,runScenario,scenarioPacket,validateDraft} from '../investment-model/index.js';
import {employmentSummary} from '../investment-model/employment-outcomes.js';
const root=new URL('../',import.meta.url),json=path=>JSON.parse(readFileSync(new URL(path,root),'utf8'));
const config=json('investment-model/model-config.json'),presets=json('investment-model/portfolios.json'),expected=json('investment-model/reference-results.json');
const close=(a,b,tolerance=1e-10)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} differs from ${b}`);

test('copied numerical engine retains the audited upstream bytes',()=>{
  const upstream=json('investment-model/upstream.json');
  for(const [name,sha]of Object.entries(upstream.files))assert.equal(createHash('sha256').update(readFileSync(new URL('investment-model/'+name,root))).digest('hex'),sha);
});

test('five equal-budget portfolios reproduce the reference results without changing inputs',()=>{
  const before=JSON.stringify(config);
  for(const preset of presets){
    const draft=presetDraft(config,preset),snapshot=structuredClone(draft),result=runScenario(config,draft),target=expected.portfolios.find(p=>p.id===preset.id).employment;
    assert.equal(allocatedUsd(draft),1000000);assert.equal(result.scenario.cost,1000);assert.equal(result.scenario.history.length,31);
    for(const key of ['averageAdditionalEmployment','employmentAtFundingEnd','employmentAfterFunding','employmentRetainedRatio'])close(result.employment[key],target[key]);
    assert.deepEqual(runScenario(config,draft),result);
    for(const frame of result.scenario.history.slice(19))assert.equal(frame.spendNow,0);
    for(const frame of result.scenario.history.slice(22))assert.ok(Object.values(frame.doses).every(n=>n===0));
    assert.deepEqual(draft,snapshot);
  }
  assert.equal(JSON.stringify(config),before);
});

test('currency conversion, partial allocation and zero budget are explicit',()=>{
  const draft=presetDraft(config,presets.find(p=>p.id==='articulated'),123456.78),result=runScenario(config,draft);
  close(result.scenario.cost,123.45678);close(result.scenario.final.spent*1000,123456.78,1e-7);
  draft.allocationUsd.projects=0;assert.equal(validateDraft(config,draft).length,0);
  const zero=presetDraft(config,presets[0],0),pair=runScenario(config,zero);
  assert.deepEqual(pair.scenario.history,pair.reference.history);
  close(pair.employment.averageAdditionalEmployment,0);
});

test('invalid budgets and allocations cannot enter the solver',()=>{
  const draft=presetDraft(config,presets[0]);
  for(const value of [-1,NaN,Infinity,1000001])assert.throws(()=>runScenario(config,{...draft,budgetUsd:value}));
  assert.throws(()=>runScenario(config,{...draft,allocationUsd:{...draft.allocationUsd,projects:1}}));
  assert.throws(()=>runScenario(config,{...draft,allocationUsd:{...draft.allocationUsd,learning:-1}}));
  assert.throws(()=>runScenario(config,{...draft,allocationUsd:{...draft.allocationUsd,unknown:1}}));
  assert.throws(()=>presetDraft(config,{weights:{learning:.5}},1000));
});

test('saved scenarios retain inputs, reject incompatible assumptions and ignore supplied results',()=>{
  const scenario={id:'saved-1',name:'A portfolio',draft:presetDraft(config,presets[0]),createdAt:'2026-12-02T00:00:00.000Z'};
  const packet=scenarioPacket(config,scenario);packet.results.employment.employmentAfterFunding=999999;
  const restored=readScenario(config,JSON.parse(JSON.stringify(packet)));
  assert.deepEqual(restored,scenario);assert.ok(runScenario(config,restored.draft).employment.employmentAfterFunding<100);
  const changed=structuredClone(config);changed.settings.economy.jobCost+=1;
  assert.notEqual(contextKey(config),contextKey(changed));assert.throws(()=>readScenario(changed,packet));
  const wrongTerritory=structuredClone(config);wrongTerritory.territoryId='urdaibai';assert.throws(()=>readScenario(wrongTerritory,packet));
  packet.scenario.draft.allocationUsd.learning=-1;assert.throws(()=>readScenario(config,packet));
});

test('employment metrics use the funded window and the exact 12-month checkpoint',()=>{
  const scenario={settings:{start:0,duration:2},history:Array.from({length:15},(_,month)=>({month,jobs:1000}))},reference={history:Array.from({length:15},(_,month)=>({month,jobs:999}))};
  scenario.history[1].jobs=10;reference.history[1].jobs=2;scenario.history[2].jobs=20;reference.history[2].jobs=4;scenario.history[14].jobs=15;reference.history[14].jobs=3;
  const out=employmentSummary(scenario,reference);
  assert.equal(out.averageAdditionalEmployment,12);assert.equal(out.employmentAtFundingEnd,20);assert.equal(out.employmentAfterFunding,15);assert.equal(out.employmentRetainedRatio,.75);
});

test('source references resolve and documentary counts remain distinct from model indices',()=>{
  const reading=json('content/functional-reading.json'),extra=json('content/episodes-extra.json'),episodes=[...reading.episodes,...extra.episodes];
  assert.equal(episodes.length,10);
  assert.deepEqual(Object.fromEntries(reading.functions.map(f=>[f.id,episodes.filter(e=>e.functionalReadings.some(r=>r.functionId===f.id)).length])),{mobilisation:6,knowledge:9,coordination:9,support:1});
  assert.ok(config.source.episodeIds.every(id=>episodes.some(e=>e.id===id)));
  assert.equal(config.territoryId,'necocli');assert.equal(config.settings.responseModel.id,'configurations');
});

test('new routes replace menu item six, add seven and keep the original five',()=>{
  const source=readFileSync(new URL('src/state.tsx',root),'utf8');
  const tabs=[...source.matchAll(/\{ id: '([^']+)', label: '([^']+)' \}/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(tabs.map(t=>t[0]),['territory','listening','system','relational','repertoire','investment','compare']);
  assert.equal(tabs[5][1],'Investment scenarios');assert.equal(tabs[6][1],'Compare portfolios');
});

console.log('Model under test:',fileURLToPath(new URL('investment-model/model-config.json',root)));
