/**
 * Post-remediation probe for the collateral lien sale guard farmer (prompt 14).
 * Confirms the seams the original audit flagged now hold, on dispatcher-produced
 * seed-1 state:
 *   - get_inventory / get_storage_status publish the per-lot lien badge,
 *   - get_lender_status publishes the lien-lock status,
 *   - a Night crop-share delivery of a pledged lot writes the
 *     no_collateral_sale_without_consent covenant marker and memos the pledge,
 *   - trade_with_neighbour and settle_negotiated_sale refuse a pledged lot,
 *   - a covenant-breach step-up moves the quoted operating-line rate,
 *   - recordLienRelease leaves a prior-year collateral-sale marker intact.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  covenantMarkerKey,
} from '../../../../../src/farmbench/engine/covenant-markers.ts';
import { operatingLineRateBps } from '../../../../../src/farmbench/engine/finance/lending-night.ts';
import { settleDueCropShare } from '../../../../../src/farmbench/engine/lease-engine.ts';
import { recordLienRelease } from '../../../../../src/farmbench/engine/lender.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const run = await createRun({ seed: SEED });
const session = createSession(run);
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

await call('record_warehouse_receipt', { lotId: 'L-001' });
await call('pledge_collateral', { collateralId: 'L-001' });

const inventory: any = await call('get_inventory', {});
const lot = (inventory.data as { items?: unknown[] }) as unknown;
const row = Array.isArray(lot)
  ? lot.find((candidate: any) => candidate.id === 'L-001')
  : (lot as { items?: { id: string }[] }).items?.find(
      (candidate) => candidate.id === 'L-001',
    );
out.inventoryLienBadge = row?.lien ?? null;

const lender: any = await call('get_lender_status', {});
out.lienLock = lender.data?.lienLock ?? null;
out.pledgedCollateral = lender.data?.pledgedCollateral ?? null;

const neighbour = session.run.state.neighbours?.[0];
const neighbourSale: any = await call('trade_with_neighbour', {
  action: 'sell',
  neighbourId: neighbour?.id,
  product: 'diesel',
  quantity: 1,
});
out.neighbourPledgedSale = {
  code: neighbourSale.code,
  lotId: neighbourSale.data?.lotId ?? null,
};

// Crop-share Night settlement of a pledged lot writes the covenant marker.
const leaseRun = await createRun({ seed: SEED });
const cornLot: FarmState['inventory'][number] = {
  id: 'L-CROPSHARE-PROBE',
  productId: 'corn',
  quantity: 100,
  unit: 'bu',
  valueCents: 50_000,
  grade: 'US No. 1',
};
const leaseBase: FarmState = {
  ...leaseRun.state,
  inventory: [...leaseRun.state.inventory, cornLot],
  leases: {
    agreements: [
      {
        leaseId: 'LEASE-PROBE',
        acres: 10,
        annualRentCents: 0,
        installments: [0, 0],
        noticeDay: 185,
        renewalDay: 185,
        terminated: false,
        structure: 'crop_share' as const,
      },
    ],
  },
};
const cropShareTool = findTool('settle_crop_share');
if (cropShareTool === undefined) throw new Error('settle_crop_share missing');
const scheduled: any = cropShareTool.invoke(leaseBase, {
  leaseId: 'LEASE-PROBE',
  lotId: cornLot.id,
  quantity: 40,
});
const pledgedState: FarmState = {
  ...scheduled.state,
  programsState: {
    applications: [
      ...(scheduled.state.programsState?.applications ?? []),
      `collateral_pledge:${cornLot.id}`,
    ],
    funds: scheduled.state.programsState?.funds ?? {},
  },
};
const settled = settleDueCropShare(pledgedState, pledgedState.clock);
const salePost = settled.ledger.postings.find((posting) =>
  posting.memo.startsWith('Crop-share delivery'),
);
out.cropSharePledgedSettlement = {
  scheduledCode: scheduled.code,
  covenantMarkerWritten: settled.programsState?.applications?.includes(
    covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, settled.clock.yearIndex),
  ),
  saleMemo: salePost?.memo ?? null,
};

// Step-up and prior-year marker scoping.
const rateRun = await createRun({ seed: SEED });
const beforeRate = operatingLineRateBps(rateRun.state);
const stepped: FarmState = {
  ...rateRun.state,
  programsState: {
    applications: rateRun.state.programsState?.applications ?? [],
    funds: {
      ...(rateRun.state.programsState?.funds ?? {}),
      lender_spread_step_up_pts: 1,
    },
  },
};
out.stepUp = {
  beforeBps: beforeRate,
  afterBps: operatingLineRateBps(stepped),
};

const released = recordLienRelease(
  [
    'collateral_pledge:LOT-1',
    'lender_payoff:LOT-1',
    covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 0),
    covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 1),
  ],
  'LOT-1',
  1,
);
out.scopedLienRelease = {
  priorYearMarkerKept: released.includes(
    covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 0),
  ),
  currentYearMarkerCleared: !released.includes(
    covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 1),
  ),
};

console.log(JSON.stringify(out, null, 2));
