/**
 * Fixed-seed (seed 1) orientation probe.
 * Shows what the agent can read before deciding on a sale: the commodity
 * price board, the macro-coupled input quotes and their published terms, and
 * the sales slice. Also checks whether a newly harvested corn lot is surfaced
 * by the bounded saleable-lots slice.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
(session.run as any).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-MACRO-CORN', productId: 'corn', quantity: 1000, unit: 'bu', grade: 'US No. 1', moisturePct: 14, storageStructureId: 'elevator', valueCents: 1000 * 460 },
  ],
};
await invokeTool(session, 'advance_one_day');

const prices = await invokeTool(session, 'get_market_prices', {});
const input = await invokeTool(session, 'get_input_market', {});
const obs = await invokeTool(session, 'get_observation', {});
const p: any = prices.data ?? {};
const quotes = input.data?.products ?? [];
const row = (id: string) => {
  const q = quotes.find((x: any) => x.productId === id);
  return q === undefined ? null : ({
    productId: q.productId, basePriceCents: q.basePriceCents, unitPriceCents: q.unitPriceCents,
    priceIndexId: q.priceIndexId, commodityMovePct: q.commodityMovePct,
    betaCommodity: q.betaCommodity, betaEnergy: q.betaEnergy, energyMovePct: q.energyMovePct,
  });
};
const saleable = (obs.data?.sales?.saleableLots ?? []);
const out = {
  clock: { yearIndex: st().clock.yearIndex, day: st().clock.day, phase: st().clock.phase },
  marketBoard: {
    cornPriceCents: p.pricesCents?.corn,
    cornBasePriceCents: p.priceProfiles?.corn?.basePriceCents,
    lastClose: p.lastClose,
    hasPriceProfiles: p.priceProfiles !== undefined,
  },
  inputBoard: {
    quoteCount: quotes.length,
    sample: {
      fertilizer: row('fertilizer-n'), diesel: row('diesel'),
      chemical: row('herbicide-broadleaf'), feed: row('cattle-grain'),
    },
  },
  salesSlice: {
    saleableIds: saleable.map((l: any) => l.lotId),
    includesNewCornLot: saleable.some((l: any) => l.lotId === 'L-MACRO-CORN'),
    saleableQuote: saleable.map((l: any) => ({ lotId: l.lotId, cropId: l.cropId, netQuoteCentsPerUnit: l.netQuoteCentsPerUnit, quoteAgeDays: l.quoteAgeDays })),
    buyerTermsEnablingTool: obs.data?.sales?.buyerTerms?.enablingTool ?? null,
  },
  combinedVisibility: {
    observationHasInputQuotes: JSON.stringify(obs.data ?? {}).includes('unitPriceCents'),
    observationHasCommodityBoard: JSON.stringify(obs.data ?? {}).includes('priceProfiles'),
    requiresTwoCalls: true,
  },
};
console.log(JSON.stringify(out, null, 2));
