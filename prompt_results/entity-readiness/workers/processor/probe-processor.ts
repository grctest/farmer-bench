import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import { marketsToolEntries } from '../../../../src/farmbench/tools/registry/markets.ts';
import { communityToolEntries } from '../../../../src/farmbench/tools/registry/community.ts';
import { adjustReputation, processorReputationKey, getProcessorReputationScore } from '../../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const state = buildStartingState(catalog);
console.log('seeded keys', Object.keys(state.reputation?.counterparties ?? {}).filter(k => k.startsWith('processor')));
console.log('score prairie', getProcessorReputationScore(state, 'prairie_processing'));

function invoke(entries: any, name: string, st: FarmState, args: any) {
  const e = entries.find((c: any) => c.tool.name === name);
  return e.tool.invoke(st, args, { catalog, seed: 'probe' });
}

const withHerd: FarmState = { ...state, livestock: [{ id: 'H-P', speciesId: 'layer', head: 10, valueCents: 0 }] };
const r = invoke(marketsToolEntries, 'send_to_processing', withHerd, { species: 'layer', headCount: 10, processorId: 'county_lockup' });
console.log('county code', r.code, (r.data as any).processorStandingKey, (r.data as any).payoutCents);
console.log('score after county', getProcessorReputationScore(r.state, 'county_lockup'), getProcessorReputationScore(r.state, 'prairie_processing'));

const bad = invoke(marketsToolEntries, 'send_to_processing', withHerd, { species: 'layer', headCount: 10, processorId: 'nope' });
console.log('unknown', bad.code);

// get_reputation per id
const rep = invoke(communityToolEntries, 'get_reputation', r.state, { counterpartyId: 'processor:county_lockup' });
console.log('get_reputation', rep.code, (rep.data as any).score, (rep.data as any).band, (rep.data as any).priceMultiplier);

// blacklisted
const black = adjustReputation(state, processorReputationKey('prairie_processing'), -50, 'probe');
const b1 = invoke(marketsToolEntries, 'send_to_processing', withHerd, { species: 'layer', headCount: 10 });
console.log('blacklist send', b1.code);

const blackHerd: FarmState = { ...black, livestock: [{ id: 'H-P', speciesId: 'layer', head: 10, valueCents: 0 }] };
const b2 = invoke(marketsToolEntries, 'send_to_processing', blackHerd, { species: 'layer', headCount: 10 });
console.log('blacklist send2', b2.code, (b2.data as any));
const b3 = invoke(marketsToolEntries, 'send_to_processing', blackHerd, { species: 'layer', headCount: 10, processorId: 'county_lockup' });
console.log('blacklist prairie only, county ok?', b3.code);
