/**
 * Fixed-seed (seed 1) orientation probe: what does get_observation expose
 * before a spot sale, and does the sales slice budget hide saleable lots?
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

const call = async (session: any, name: string, args: unknown) => {
  (session as any).roundsUsed = 0;
  return invokeTool(session, name, args, `orient-${name}-${Math.random()}`);
};

const harvestLot = (id: string, productId: string, quantity: number) => ({
  id,
  productId,
  quantity,
  unit: 'bu',
  valueCents: 4600000,
  moisturePct: 15.5,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: productId,
    harvestYearIndex: 0,
    day: 1,
    yieldBu: quantity,
  },
});

// --- A. Fresh run: fresh observation, standing tools.
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const obs: any = (await call(session, 'get_observation', {})).data;
  const standing: any = await call(session, 'get_market_standing', {});
  console.log(
    'FRESH',
    JSON.stringify({
      salesKeys: obs?.sales === undefined ? [] : Object.keys(obs.sales).sort(),
      salesChars: JSON.stringify(obs?.sales ?? {}).length,
      buyerStanding: obs?.sales?.buyerStanding ?? null,
      elevatorSlice: obs?.sales?.elevator ?? null,
      getMarketStandingCode: standing.code,
      getMarketStanding: standing.data ?? null,
    }),
  );
}

// --- B. Corn lot only (no diesel), to see the saleable lot and quote.
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [harvestLot('L-CORN-ONLY', 'corn', 10000)],
      clock: clockAtTick((1 - 1) * 4 + 2),
    },
  } as typeof session.run;
  const obs: any = (await call(session, 'get_observation', {})).data;
  const lots = obs?.sales?.saleableLots ?? [];
  console.log(
    'CORN_ONLY',
    JSON.stringify({
      salesKeys: obs?.sales === undefined ? [] : Object.keys(obs.sales).sort(),
      saleableCount: lots.length,
      saleableLots: lots,
      buyerStanding: obs?.sales?.buyerStanding ?? null,
    }),
  );
}

// --- C. Two lots: diesel L-001 (existing) + corn, to test the char budget.
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        harvestLot('L-CORN-TWO', 'corn', 10000),
      ],
      clock: clockAtTick((1 - 1) * 4 + 2),
    },
  } as typeof session.run;
  const obs: any = (await call(session, 'get_observation', {})).data;
  const lots = obs?.sales?.saleableLots ?? [];
  console.log(
    'TWO_LOTS',
    JSON.stringify({
      salesChars: JSON.stringify(obs?.sales ?? {}).length,
      saleableCount: lots.length,
      lotIds: lots.map((l: any) => l.lotId),
      cornVisible: lots.some((l: any) => l.lotId === 'L-CORN-TWO'),
    }),
  );
}

// --- D. get_inventory read for the same two-lot state.
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        harvestLot('L-CORN-TWO', 'corn', 10000),
      ],
      clock: clockAtTick((1 - 1) * 4 + 2),
    },
  } as typeof session.run;
  const inv: any = await call(session, 'get_inventory', {});
  console.log(
    'GET_INVENTORY',
    JSON.stringify({
      code: inv.code,
      inventoryKeys:
        inv.data === undefined || inv.data === null
          ? null
          : Object.keys(inv.data).sort(),
      cornLot:
        inv.data?.lots?.find((l: any) => l.id === 'L-CORN-TWO') ??
        inv.data?.inventory?.find?.((l: any) => l.id === 'L-CORN-TWO') ??
        null,
      raw: JSON.stringify(inv.data).slice(0, 1500),
    }),
  );
}
