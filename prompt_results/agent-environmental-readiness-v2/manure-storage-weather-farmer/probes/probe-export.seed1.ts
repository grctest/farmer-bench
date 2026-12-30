/**
 * Fixed-seed probe for the manure-storage-weather farmer lens (prompt 59):
 * stage 5 export — haulManure mints an already-settled lot that bulk sale
 * retires without a second credit, and the 24-haul annual cap holds.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/probes/probe-export.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  advanceManureStorageNight,
  haulManure,
  haulsForYear,
  manureStorageFor,
  registerManureFacility,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });

let base = {
  ...run.state,
  livestock: run.state.livestock.map((herd) => ({
    ...herd,
    manureKg: 5000,
  })),
};
const reg = registerManureFacility(base, 'MF-EXPORT', 'stockpile', 10000);
if (!reg.ok) throw new Error('register failed');
base = reg.state;
base = advanceManureStorageNight(base, base.clock, seed);

const session = createSession({ ...run, state: base });
const cashStart = session.run.state.finance.cashCents;
const sell = await invokeTool(session, 'manage_manure', {
  action: 'sell',
  facilityId: 'MF-EXPORT',
  kg: 1000,
  distanceKm: 5,
});
const cashAfterSell = session.run.state.finance.cashCents;
const minted = session.run.state.inventory.find(
  (lot) => lot.productId === 'manure',
);
const levelAfterSell =
  session.run.state.extendedSystems?.manureStorage?.facilities[0]?.levelKg;

const bulk = await invokeTool(session, 'sell_bulk_lot', {
  inventoryLotId: minted?.id,
  qty: 1000,
});
const cashAfterBulk = session.run.state.finance.cashCents;
const lotAfterBulk = session.run.state.inventory.find(
  (lot) => lot.id === minted?.id,
);
const repeat = await invokeTool(session, 'sell_bulk_lot', {
  inventoryLotId: minted?.id,
  qty: 1000,
});

// Level is now 4000 kg; a non-sale haul should book freight with no minted lot.
const haulSession = createSession({ ...run, state: session.run.state });
const cashBeforeHaul = haulSession.run.state.finance.cashCents;
const haul = await invokeTool(haulSession, 'manage_manure', {
  action: 'haul',
  facilityId: 'MF-EXPORT',
  kg: 500,
  distanceKm: 5,
});
const lotAfterHaul = haulSession.run.state.inventory.find(
  (lot) => lot.productId === 'manure' && lot.quantity > 0,
);

// Annual haul cap: 24 records allowed in one crop year.
let capped = haulSession.run.state;
let capCode = 'OK';
for (let i = 0; i < 30; i += 1) {
  const next = haulManure(capped, 'MF-EXPORT', 1, 0, capped.clock, false);
  if (!next.ok) {
    capCode = next.code;
    break;
  }
  capped = next.state;
}

const out = {
  seed,
  sell: {
    code: sell.code,
    data: sell.data,
    cashDelta: cashAfterSell - cashStart,
    levelAfterSell,
    mintedLot: minted,
  },
  bulkSale: {
    code: bulk.code,
    data: bulk.data,
    cashDelta: cashAfterBulk - cashAfterSell,
    lotAfterBulk,
  },
  repeatBulkSale: { code: repeat.code, data: repeat.data },
  haul: {
    code: haul.code,
    data: haul.data,
    cashDelta: haulSession.run.state.finance.cashCents - cashBeforeHaul,
    mintedLot: lotAfterHaul ?? null,
  },
  annualCap: {
    capCode,
    haulsThisYear: haulsForYear(capped, capped.clock.yearIndex).length,
    facilityLevel: manureStorageFor(capped)?.facilities[0]?.levelKg,
  },
};
console.log(JSON.stringify(out, null, 2));
