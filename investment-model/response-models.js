/* Alternative constitutive hypotheses. Deterministic, no source-count conversion. */
export const FUNCTION_IDS=['mobilisation','knowledge','coordination','support'];
const EDGES=FUNCTION_IDS.flatMap((a,i)=>FUNCTION_IDS.slice(i+1).map(b=>({a,b,id:a+'|'+b})));
export const RESPONSE_MODELS=[
 {id:'original',label:'Original · mean articulation',description:'The four capacities combine geometrically; articulation is the average of six links.',equation:'R = geometricMean(M, K, C, S) × mean(six links)',color:'#b3c2cd'},
 {id:'connectivity',label:'Network · connectivity',description:'Response depends on connections spanning all four functions. An isolated required function suppresses the response.',equation:'R = geometricMean(M, K, C, S) × λ₂(L) / 4',color:'#8dd5ee'},
 {id:'complementarity',label:'Functions · stronger complementarity',description:'The weakest capacities have greater influence. Adjust how strongly they limit the joint response.',equation:'R = CESρ(M, K, C, S) × mean(six links)',color:'#f2b56b'},
 {id:'configurations',label:'Configurations · joint activation',description:'Three illustrative responses each require all four functions. Joint articulation develops through funding and practice, and can decay.',equation:'R = Σ weightₕ × activationₕ × min(1, M/rₕM, K/rₕK, C/rₕC, S/rₕS)',color:'#9cedd8'}
];
export const DEFAULT_RESPONSE_MODEL={
 id:'original',cesRho:-4,configurationReinforcement:.8,configurationDecay:.04,
 configurations:[
  {id:'joint-production',label:'Joint production and market access',weight:.45,initialActivation:.25,requirements:{mobilisation:.5,knowledge:.4,coordination:.6,support:.35}},
  {id:'shared-learning',label:'Shared learning into practice',weight:.3,initialActivation:.2,requirements:{mobilisation:.35,knowledge:.7,coordination:.5,support:.45}},
  {id:'sustained-participation',label:'Sustained participation',weight:.25,initialActivation:.3,requirements:{mobilisation:.4,knowledge:.3,coordination:.45,support:.65}}
 ]
};
const bound=x=>Math.max(0,Math.min(1,x));
function finite(x,name,min,max){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw Error('Invalid '+name);return x;}
export function normalizeResponseModel(input){
 if(input!==undefined&&(input===null||typeof input!=='object'||Array.isArray(input)))throw Error('Invalid response model');
 const model={...structuredClone(DEFAULT_RESPONSE_MODEL),...structuredClone(input||{})};
 if(!RESPONSE_MODELS.some(m=>m.id===model.id))throw Error('Unknown response equation');
 finite(model.cesRho,'CES exponent',-20,1);finite(model.configurationReinforcement,'configuration reinforcement',0,2);finite(model.configurationDecay,'configuration decay',0,1);
 if(!Array.isArray(model.configurations)||!model.configurations.length||model.configurations.length>8)throw Error('Expected 1–8 model response configurations');
 const ids=new Set();let total=0;
 for(const c of model.configurations){
  if(!c||typeof c.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(c.id)||ids.has(c.id)||typeof c.label!=='string'||!c.label.trim()||c.label.length>120)throw Error('Invalid model configuration');
  ids.add(c.id);finite(c.weight,'configuration weight',0,1);total+=c.weight;finite(c.initialActivation,'initial configuration activation',0,1);
  if(!c.requirements||FUNCTION_IDS.some(f=>!Object.hasOwn(c.requirements,f)))throw Error('A model response must specify all four functional requirements');
  for(const f of FUNCTION_IDS)finite(c.requirements[f],'functional requirement',.05,1);
 }
 if(total<=0)throw Error('At least one model configuration needs positive weight');
 return model;
}
export function capacityCombination(capacities,rho=0){
 const xs=FUNCTION_IDS.map(f=>capacities[f]);
 if(rho<=0&&xs.some(x=>x===0))return 0;
 if(Math.abs(rho)<1e-6)return Math.pow(xs.reduce((n,x)=>n*x,1),.25);
 if(rho>0)return Math.pow(xs.reduce((n,x)=>n+Math.pow(x,rho),0)/4,1/rho);
 const logs=xs.map(x=>rho*Math.log(x)),peak=Math.max(...logs);
 return Math.exp((peak+Math.log(logs.reduce((n,v)=>n+Math.exp(v-peak),0)/4))/rho);
}
export function algebraicConnectivity(links){
 const matrix=Array.from({length:4},()=>Array(4).fill(0));
 for(const p of EDGES){const i=FUNCTION_IDS.indexOf(p.a),j=FUNCTION_IDS.indexOf(p.b),w=links[p.id];matrix[i][i]+=w;matrix[j][j]+=w;matrix[i][j]=-w;matrix[j][i]=-w;}
 // Symmetric Jacobi eigensolver; the four eigenvalues are real.
 for(let sweep=0;sweep<80;sweep++){
  let p=0,q=1,largest=0;
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(Math.abs(matrix[i][j])>largest){largest=Math.abs(matrix[i][j]);p=i;q=j;}
  if(largest<1e-14)break;
  const theta=.5*Math.atan2(2*matrix[p][q],matrix[q][q]-matrix[p][p]),c=Math.cos(theta),s=Math.sin(theta),app=matrix[p][p],aqq=matrix[q][q],apq=matrix[p][q];
  matrix[p][p]=c*c*app-2*s*c*apq+s*s*aqq;matrix[q][q]=s*s*app+2*s*c*apq+c*c*aqq;matrix[p][q]=matrix[q][p]=0;
  for(let k=0;k<4;k++)if(k!==p&&k!==q){const kp=matrix[k][p],kq=matrix[k][q];matrix[k][p]=matrix[p][k]=c*kp-s*kq;matrix[k][q]=matrix[q][k]=s*kp+c*kq;}
 }
 const values=matrix.map((row,i)=>row[i]).sort((a,b)=>a-b);
 return bound(Math.abs(values[1])<1e-14?0:values[1]/4);
}
function configurationContext(capacities,links,configuration){
 const ratios=FUNCTION_IDS.map(f=>({functionId:f,value:capacities[f]/configuration.requirements[f]})),bottleneck=Math.min(1,...ratios.map(x=>x.value));
 const weights=EDGES.map(e=>configuration.requirements[e.a]*configuration.requirements[e.b]),sum=weights.reduce((a,b)=>a+b,0);
 return {bottleneck,limitingFunctions:bottleneck>=1?[]:ratios.filter(x=>Math.abs(x.value-bottleneck)<1e-9).map(x=>x.functionId),pairArticulation:EDGES.reduce((n,e,i)=>n+weights[i]*links[e.id],0)/sum,edgeWeights:weights.map(w=>w/sum)};
}
export const initialConfigurationState=model=>Object.fromEntries(model.configurations.map(c=>[c.id,c.initialActivation]));
export function advanceConfigurationState(states,capacities,links,linkGains,retention,model){
 const next={};
 for(const configuration of model.configurations){
  const context=configurationContext(capacities,links,configuration),fundedGain=EDGES.reduce((n,e,i)=>n+context.edgeWeights[i]*linkGains[e.id],0);
  let q=states[configuration.id];
  // Ten deterministic Euler substeps per model month. Inputs held at the previous state.
  for(let step=0;step<10;step++)q=bound(q+.1*((fundedGain+model.configurationReinforcement*context.bottleneck*context.pairArticulation*q*q)*(1-q)-model.configurationDecay*retention*q));
  next[configuration.id]=q;
 }
 return next;
}
export function evaluateResponse(capacities,links,model,states=initialConfigurationState(model)){
 const functional=capacityCombination(capacities,model.id==='complementarity'?model.cesRho:0),articulation=EDGES.reduce((n,e)=>n+links[e.id],0)/6;
 if(model.id==='configurations'){
  const total=model.configurations.reduce((n,c)=>n+c.weight,0),configurations=model.configurations.map(c=>{const context=configurationContext(capacities,links,c),activation=states[c.id];finite(activation,'configuration activation',0,1);return {id:c.id,label:c.label,weight:c.weight/total,requirements:{...c.requirements},activation,bottleneck:context.bottleneck,pairArticulation:context.pairArticulation,limitingFunctions:context.limitingFunctions,contribution:c.weight/total*activation*context.bottleneck};});
  return {functional:configurations.reduce((n,c)=>n+c.weight*c.bottleneck,0),articulation:configurations.reduce((n,c)=>n+c.weight*c.activation,0),response:configurations.reduce((n,c)=>n+c.contribution,0),configurations};
 }
 const a=model.id==='connectivity'?algebraicConnectivity(links):articulation;
 return {functional,articulation:a,response:functional*a};
}
