import { runScriptedFarmYear } from './src/farmbench/runner/scripted.ts';
import {
  isRankable, shouldExcludeFromRanking, MIN_RANKED_ATTEMPTS,
  isSmallRankedSample, RANKABLE_OUTCOMES, requiresSameSeedReplacement,
} from './src/farmbench/runner/rankability.ts';
import { buildLeaderboard } from './src/farmbench/runner/results.ts';
import {
  buildSeasonLeaderboard, buildSeasonReport, manifestsToResultRecords,
} from './src/farmbench/season/reports.ts';
import {
  planSeasonAttempts, startSeasonAttempt, failSeasonAttempt,
  archiveSeasonAttempt, replaceHarnessFailedAttempt, assertSeasonCloseable,
  completeSeasonAttempt,
} from './src/farmbench/season/manager.ts';
import { fallbackHarnessManifest } from './src/farmbench/season/attempt.ts';
import { validityReleaseReport } from './src/farmbench/validity/gates.ts';
import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
import { listTools } from './src/farmbench/tools/registry.ts';

const out: string[] = [];
const log = (...a: unknown[]) => out.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));

log('=== SECTION A: helper constants and outcome classification (exposed helpers) ===');
log('MIN_RANKED_ATTEMPTS', MIN_RANKED_ATTEMPTS, 'RANKABLE_OUTCOMES', [...RANKABLE_OUTCOMES]);
for (const o of ['completed','bankrupt','agent_failure','provider_failure','interrupted','harness_error','context_overflow','MISSING']) {
  const rec: any = o === 'MISSING' ? {} : { outcome: o };
  log(`classify ${o}: exclude=${shouldExcludeFromRanking(rec)} rankable=${isRankable(rec)} sameSeedReplacement=${requiresSameSeedReplacement(o)}`);
}

log('=== SECTION B: five fixed-seed 365-day seasons via public tool surface (scripted dispatcher driver) ===');
const seeds = ['1','1:replicate:2','1:replicate:3','1:replicate:4','1:replicate:5'];
const seasons: any[] = [];
for (const seed of seeds) {
  const r = await runScriptedFarmYear(seed);
  seasons.push(r);
  log(`season seed=${seed} outcome=${r.score.outcome} profitCents=${r.score.profitCents} terminalNavCents=${r.score.terminal.total} finalHash=${r.finalHash} ticks=${r.ticks} completedYears=${r.completedYears} rankable=${isRankable({outcome:r.score.outcome})}`);
}
const sameTwice = await runScriptedFarmYear('1');
log('determinism seed1 rerun hashMatches=' + (sameTwice.finalHash === seasons[0].finalHash));

function makeScore(nav: number): any {
  const b = (total: number) => ({ cash: total, inventory: 0, machinery: 0, structures: 0, livestock: 0, apiary: 0, growingCrops: 0, perennialStands: 0, land: 0, receivables: 0, prepaidExpenses: 0, termLoanDebt: 0, debt: 0, obligations: 0, total });
  const opening = b(nav - 1000);
  const terminal = b(nav);
  return { opening, terminal, profitCents: 1000, profitable: true, outcome: 'completed', openingBases: {holding: opening, forced: opening}, terminalBases: {holding: terminal, forced: terminal} };
}
function manifest(runId: string, outcome: string | undefined, failureClass: string | null, nav: number): any {
  const score = makeScore(nav);
  score.outcome = outcome;
  return {
    runId, seasonId: 'S1', provider: 'mock', modelKey: 'probe-model', seed: '1', baseSeed: '1', runNumber: 1,
    outcome, failureClass, score, navCents: nav, navBasis: outcome === 'completed' ? 'holding' : 'forced',
    excludedFromRanking: shouldExcludeFromRanking({outcome, failureClass}), openingNavCents: nav - 1000,
    stateHash: 'h', transcriptRounds: 1, usage: {promptTokens:1, completionTokens:1, totalTokens:2},
    latencyMs: 1, stance: 'baseline', inspectionProbability: 0, contextSource: 'probe', contextTokens: 1,
    promptTemplateHash: 'p', noActionResponses: 0, malformedResponses: 0,
  };
}

log('=== SECTION C: exclusion check — are non-rankable outcomes actually removed? ===');
const rankable = manifest('R-ok','completed',null,100000);
const failed = manifest('F-fail','provider_failure','provider_failure',90000);
const boardRanked = buildSeasonLeaderboard([rankable, failed]);
log('ranked board entries=' + boardRanked.entries.length + ' runIds=' + JSON.stringify(boardRanked.entries.map(e=>e.runs.map(r=>r.runId))) + ' excludedPresentInRanked=' + JSON.stringify(JSON.stringify(boardRanked).includes('F-fail')));
const boardAll = buildSeasonLeaderboard([rankable, failed], {includeExcluded:true});
log('audit board entries=' + boardAll.entries.length + ' runIds=' + JSON.stringify(boardAll.entries.map(e=>e.runs.map(r=>r.runId))) + ' excludedPresentInAudit=' + JSON.stringify(JSON.stringify(boardAll).includes('F-fail')));
try { buildLeaderboard(manifestsToResultRecords([rankable, failed])); log('buildLeaderboard(mixed) DID NOT THROW'); }
catch (e:any) { log('buildLeaderboard(mixed) THREW: ' + e.message); }
try { buildSeasonLeaderboard([failed]); log('all-excluded board DID NOT THROW'); }
catch (e:any) { log('all-excluded board THREW: ' + e.message); }
const missingOutcome = manifest('R-missing', undefined, null, 80000);
delete (missingOutcome as any).outcome; delete (missingOutcome as any).score.outcome;
const missBoard = buildSeasonLeaderboard([missingOutcome]);
log('missing-outcome manifest: policyExcluded=' + shouldExcludeFromRanking(missingOutcome) + ' enteredRankedBoard=' + JSON.stringify(missBoard.entries.some(e=>e.runs.some(r=>r.runId==='R-missing'))));

log('=== SECTION D: small-sample probe (1..5 ranked runs) ===');
for (let n=1;n<=5;n++) {
  const ms = Array.from({length:n},(_,i)=>manifest('S-'+i,'completed',null,100000+i));
  const b = buildSeasonLeaderboard(ms);
  const e:any = b.entries[0];
  log(`n=${n} entryCount=${b.entries.length} runCount=${e.runCount} smallSample=${e.smallSample} minimumRankedSamples=${e.minimumRankedSamples} rank=${e.rank} medianNav=${e.medianTerminalNavCents}`);
}

log('=== SECTION E: strong-claim check — V1..V9 all pass with ONE ranked outcome ===');
const evidence: any = {
  v1: { committedSeedSetHash:'h', models:[{modelKey:'m',seedSetHash:'h',startStateHash:'s',promptHash:'p',rulesHash:'r',toolsHash:'t',settingsHash:'cfg',inspectionProbability:null,stance:null,difficulty:null,observability:null,perturbation:null}]},
  v2: { outcomes:[{runId:'S-0',status:'completed',excluded:false,stopPointNavCents:100000}] },
  v3: { archives:[{runId:'S-0',checksumValid:true,requiredRecordsPresent:true,reportMatchesSavedScore:true}] },
  v4: { openingNav:true,terminalNav:true,assets:true,liabilities:true,cropsCrossingDay365:true,bankruptcy:true },
  v5: { ticks:1460,navCents:100000,viable:true },
  v6: { total:3,passed:3,confirmedScoreBreaking:0 },
  v7: { strategies:4,seeds:4,obviousRiskFreeDominant:false },
  v8: { metrics:[{id:'band-1',withinBand:true}] },
  v9: { declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[] },
};
const rel = validityReleaseReport(evidence);
log('rankedOutcomesInEvidence=1 publishable=' + rel.publishable + ' gatesPass=' + rel.results.filter(r=>r.pass).length + '/' + rel.results.length + ' gateIds=' + rel.results.map(r=>r.id+':'+r.pass).join(','));

log('=== SECTION F: failed-attempt handling — harness replacement ===');
let attempts: any[] = planSeasonAttempts({ seasonId:'S1', seeds:['1'], modelKeys:['probe-model'], runCount:1 });
const rid = attempts[0].runId;
attempts = startSeasonAttempt(attempts, rid);
attempts = failSeasonAttempt(attempts, rid, 'harness_error', '/archive/harness.json');
attempts = archiveSeasonAttempt(attempts, rid, '/archive/harness.json');
const failedAttempt = attempts.find(a=>a.runId===rid);
log('failed attempt status=' + failedAttempt.status + ' failureClass=' + failedAttempt.failureClass + ' rankable=' + isRankable(failedAttempt));
try { assertSeasonCloseable(attempts); log('closeable WITHOUT replacement: YES'); }
catch (e:any) { log('closeable WITHOUT replacement THREW: ' + e.message); }
const replId = rid + ':replacement:1';
attempts = replaceHarnessFailedAttempt(attempts, rid, replId);
const repl = attempts.find(a=>a.runId===replId);
log('replacement created: status=' + repl.status + ' seed=' + repl.seed + ' baseSeed=' + repl.baseSeed + ' replacementOfRunId=' + repl.replacementOfRunId + ' sameSeed=' + (repl.seed===failedAttempt.seed));
attempts = startSeasonAttempt(attempts, replId);
attempts = archiveSeasonAttempt(attempts, replId, '/archive/replacement.json');
attempts = completeSeasonAttempt(attempts, replId, '/archive/replacement.json');
const close = assertSeasonCloseable(attempts);
log('closeable WITH replacement: YES replaced=' + close.replaced + ' (helper declares+completes but never executes a new attempt)');
const hm: any = fallbackHarnessManifest({ runId:'H-1', seasonId:'S1', provider:'mock', modelKey:'probe-model', seed:'1', runNumber:1, failureClass:'harness_error' } as any);
log('fallbackHarnessManifest rankable=' + isRankable(hm) + ' excludedFromRanking=' + hm.excludedFromRanking + ' failureClass=' + hm.failureClass);
try { replaceHarnessFailedAttempt(attempts, attempts[1].runId, 'x:y'); log('replace completed attempt ALLOWED (should fail)'); }
catch (e:any) { log('replace completed attempt THREW: ' + e.message); }

log('=== SECTION G: orientation — does agent see rankability/sample state or enabling tool? ===');
const run = await createRun({ seed:'1' });
const session = createSession(run);
const obs = await invokeTool(session, 'get_observation', {});
const obsAny: any = obs.ok ? obs.data : {};
log('observation keys=' + JSON.stringify(Object.keys(obsAny)));
log('observation rank/sample mentions=' + JSON.stringify(JSON.stringify(obsAny).match(/rank|sample|minimum|leaderboard/gi)));
const toolNames = listTools().map(t=>t.name);
log('totalTools=' + toolNames.length + ' rankabilityRelatedTools=' + JSON.stringify(toolNames.filter(n=>/rank|leaderboard|sample|validity|publish/i.test(n))));
log('helpers exported via public ops-runner.ts:137-142 but no agent-facing tool');

console.log(out.join('\n'));
