/**
 * Fixed-seed (seed 1) energy-leg probe.
 * The beta table defines a non-zero energy coefficient for every index, but
 * the live call sites never pass an energy move and the readout hard-codes
 * `energyMovePct: 0`. This probe shows the inert energy term and quantifies
 * the quote gap for a hypothetical 10% energy move.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  MACRO_COUPLING_BETAS,
  macroAdjustedUnitPriceCents,
  macroCouplingReadout,
} from '../../../../src/farmbench/engine/input-market.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const input = await invokeTool(session, 'get_input_market', {});
const quotes = input.data?.products ?? [];
const indexed = quotes.filter((q: any) => q.priceIndexId !== null);

const betas = Object.entries(MACRO_COUPLING_BETAS).map(([id, beta]) => ({
  id, commodity: beta.commodity, energy: beta.energy,
  readout: macroCouplingReadout(id),
}));

const examples = Object.entries(MACRO_COUPLING_BETAS).map(([id, beta]) => {
  const base = quotes.find((q: any) => q.priceIndexId === id)?.basePriceCents ?? 100;
  const move = 3.26; // day-5 seeded corn close move, seed 1
  const asLive = macroAdjustedUnitPriceCents(base, id, move, 0);
  const withEnergy10 = macroAdjustedUnitPriceCents(base, id, move, 10);
  return { id, base, beta, sampledMove: move, asLive, withEnergy10, gapCents: withEnergy10 - asLive };
});

const out = {
  betas,
  liveIndexedQuotes: indexed.slice(0, 12).map((q: any) => ({
    productId: q.productId, priceIndexId: q.priceIndexId, basePriceCents: q.basePriceCents,
    unitPriceCents: q.unitPriceCents, betaCommodity: q.betaCommodity, betaEnergy: q.betaEnergy,
    energyMovePct: q.energyMovePct,
  })),
  indexedQuoteCount: indexed.length,
  allLiveEnergyMovesZero: indexed.every((q: any) => q.energyMovePct === 0),
  hypotheticalEnergyGap: examples,
};
console.log(JSON.stringify(out, null, 2));
