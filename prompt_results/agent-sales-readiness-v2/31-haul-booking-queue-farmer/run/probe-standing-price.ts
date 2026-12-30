/** Fixed-seed (seed 1) probe: delivery-window standing priced into haul terms and settlement. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { rankHaulDestinations } from '../../../../src/farmbench/tools/registry/logistics.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';

type Session = ReturnType<typeof createSession>;
const tick = (s: Session) => { s.run = endPhase(s.run, s.run.systems, s.run.expectedSystems, { validate: false }); };
const stateOf = (s: Session) => s.run.state as any;
let seq = 0;
async function call(s: Session, name: string, args: unknown) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `sp-${seq}`);
}

async function run(standing: number | null) {
  const run0 = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run0);
  const base = session.run.state as any;
  const extended = standing === null
    ? base.extendedSystems
    : {
        ...base.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          ...(base.extendedSystems?.marketSalePaths ?? {}),
          counterpartyStanding: { ...(base.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {}), coop_contract: standing },
        },
      };
  session.run = {
    ...session.run,
    state: {
      ...base,
      clock: clockAtTick((200 - 1) * 4),
      extendedSystems: extended,
      inventory: [
        ...base.inventory,
        { id: 'L-SP', productId: 'corn', quantity: 500, unit: 'bu', valueCents: 230000, grade: 'US No. 1', moisturePct: 15, storageStructureId: 'grain_bin_hopper' } as any,
      ],
      structures: base.structures.map((st: any) => st.id === 'grain_bin_hopper' ? { ...st, capacity: 5000 } : st),
    },
  } as typeof session.run;

  const catalog = await loadCatalogBundle();
  const ranked = rankHaulDestinations(stateOf(session), { catalog } as any, 'corn', 500, 15)
    .map((o: any) => ({ buyerId: o.buyerId, basisCents: o.basisCents, netRevenueCents: o.netRevenueCents }));

  await call(session, 'schedule_delivery', { dest: 'coop_contract', bushels: 500, deliveryDay: 200 });
  const haul = await call(session, 'haul_load', {
    fieldId: 'F-001', lotId: 'L-SP', bushels: 500, dest: 'coop_contract',
    machineId: 'grain_truck_25t', operatorId: 'W-owner',
  });
  let t = 0;
  while (t < 8 && !stateOf(session).inventory.some((l: any) => l.id.includes('ELEV'))) { tick(session); t += 1; }
  const receipt = stateOf(session).inventory.find((l: any) => l.id.includes('ELEV'));
  const cashBefore = stateOf(session).finance.cashCents;
  const settle = receipt ? await call(session, 'settle_elevator', { lotId: receipt.id }) : { code: 'NO_RECEIPT', data: null };
  return {
    standing,
    ranked,
    haulCode: haul.code,
    settleCode: settle.code,
    settlementCents: (settle.data as any)?.settlementCents,
    realizedPriceCentsPerBu: (settle.data as any)?.realizedPriceCentsPerBu,
    basisCentsPerBu: (settle.data as any)?.basisCentsPerBu,
    cashDelta: stateOf(session).finance.cashCents - cashBefore,
  };
}

const baseline = await run(null);
const missed = await run(64);
console.log(JSON.stringify({ baseline, missed }, null, 2));
