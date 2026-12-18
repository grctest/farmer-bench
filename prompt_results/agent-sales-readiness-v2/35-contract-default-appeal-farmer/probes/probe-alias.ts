/** Probe: default reputation write key vs standing read key for the elevator. */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { recordDefaultReputation, recordSaleReputation } from '/workspace/farmer-bench/src/farmbench/engine/reputation.ts';
import { getBuyerStanding, standingKeyForBuyer } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';

const run = await createRun({ seed: '1' });
const s0 = run.state;
console.log('standing key for spot_elevator:', standingKeyForBuyer(s0, 'spot_elevator'));
const s1 = recordDefaultReputation(s0, 'spot_elevator', 1000);
console.log('reputation record after default write:', s1.reputation?.counterparties['spot_elevator']);
console.log('standing read:', getBuyerStanding(s1, 'spot_elevator'));
const s2 = recordSaleReputation(s0, standingKeyForBuyer(s0, 'spot_elevator'), 60_000);
console.log('reputation record after sale write:', s2.reputation?.counterparties['elevator']);
