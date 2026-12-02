export const FOLLOW_UP_MONTHS=12;

export function withEmploymentFollowUp(options,months=FOLLOW_UP_MONTHS){
 const next=structuredClone(options),start=next.start??0,duration=next.duration??18,horizon=next.horizon??24;
 if(!Number.isInteger(start)||start<0||!Number.isInteger(duration)||duration<1||!Number.isInteger(horizon)||horizon<1||horizon>60||!Number.isInteger(months)||months<1||start+duration+months>60)throw Error('The model needs a complete follow-up period within its 60-month limit');
 next.horizon=Math.max(horizon,start+duration+months);return next;
}

export function employmentSummary(scenario,reference,months=FOLLOW_UP_MONTHS){
 const start=scenario.settings.start,duration=scenario.settings.duration,end=start+duration,followUp=end+months;
 const funded=scenario.history.slice(start+1,end+1),baseline=reference.history.slice(start+1,end+1);
 if(funded.length!==duration||baseline.length!==duration)throw Error('Incomplete funding-period employment history');
 const additionalFTEMonthsDuringFunding=funded.reduce((sum,h,i)=>sum+h.jobs-baseline[i].jobs,0),endJobs=scenario.history[end].jobs,endReference=reference.history[end].jobs;
 const after=scenario.history[followUp],afterReference=reference.history[followUp],available=!!after&&!!afterReference;
 return {
  fundingStartMonth:start+1,fundingEndMonth:end,fundingMonths:duration,followUpMonths:months,followUpMonth:followUp,
  averageAdditionalEmployment:additionalFTEMonthsDuringFunding/duration,
  averageEmployment:funded.reduce((sum,h)=>sum+h.jobs,0)/duration,
  additionalFTEMonthsDuringFunding,
  employmentAtFundingEnd:endJobs,additionalEmploymentAtFundingEnd:endJobs-endReference,
  followUpAvailable:available,employmentAfterFunding:available?after.jobs:null,
  additionalEmploymentAfterFunding:available?after.jobs-afterReference.jobs:null,
  employmentRetainedRatio:available&&endJobs>0?after.jobs/endJobs:null
 };
}
