/** Collateral lien remediation: badges, memo, covenant writer and rate step-up. */
import { describe, expect, test } from 'bun:test';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  covenantMarkerKey,
} from '../../../src/farmbench/engine/covenant-markers.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { operatingLineRateBps } from '../../../src/farmbench/engine/finance/lending-night.ts';
import { settleDueCropShare } from '../../../src/farmbench/engine/lease-engine.ts';
import type { NegotiationOfferState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: unknown = {},
): ToolResult {
  const definition = findTool(name);
  if (definition === undefined) throw new Error(`${name} is not registered`);
  return definition.invoke(state, args, context as never) as ToolResult;
}

function pledged(state: FarmState, lotId: string): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        `collateral_pledge:${lotId}`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function cornLot(id: string, quantity = 100): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 500,
    grade: 'US No. 1',
  };
}

function acceptedOffer(
  priceCents: number,
  quantity: number,
): NegotiationOfferState {
  return {
    round: 1,
    by: 'farmer',
    priceCents,
    quantity,
    unit: 'bu',
    yearIndex: 0,
    day: 1,
  };
}

describe('collateral lien remediation', () => {
  test('get_inventory publishes the lien badge for a pledged lot', async () => {
    const run = await createRun({ seed: 'lien-badge-inventory' });
    const lot = cornLot('LOT-BADGE');
    const state = pledged(
      { ...run.state, inventory: [lot, ...run.state.inventory] },
      lot.id,
    );
    const result = invoke('get_inventory', state, {});
    expect(result.code).toBe('OK');
    const rows = result.data as readonly (FarmState['inventory'][number] & {
      lien?: { pledged: boolean; saleBlocked: boolean };
    })[];
    const row = rows.find((candidate) => candidate.id === lot.id);
    expect(row?.lien?.pledged).toBe(true);
    expect(row?.lien?.saleBlocked).toBe(true);
  });

  test('get_storage_status publishes the lien badge for a stored lot', async () => {
    const run = await createRun({ seed: 'lien-badge-storage' });
    const lot: FarmState['inventory'][number] = {
      ...cornLot('LOT-STORAGE', 500),
      storageQuality: {
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: 1,
        handlingClass: 'grain',
      } as FarmState['inventory'][number]['storageQuality'],
    };
    const state = pledged(
      { ...run.state, inventory: [lot, ...run.state.inventory] },
      lot.id,
    );
    const result = invoke(
      'get_storage_status',
      state,
      {},
      { catalog: run.catalog },
    );
    expect(result.code).toBe('OK');
    const lots = (
      result.data as {
        lots: readonly { lotId: string; lien?: { saleBlocked: boolean } }[];
      }
    ).lots;
    const row = lots.find((candidate) => candidate.lotId === lot.id);
    expect(row?.lien?.saleBlocked).toBe(true);
  });

  test('get_lender_status publishes the lien-lock status', async () => {
    const run = await createRun({ seed: 'lien-lock-status' });
    const result = invoke('get_lender_status', run.state, {});
    expect(result.code).toBe('OK');
    const lock = (
      result.data as {
        lienLock?: { mode: string; enforced: boolean; rationale: string };
      }
    ).lienLock;
    expect(lock?.mode).toBe('memo_only');
    expect(lock?.enforced).toBe(true);
  });

  test('a Night crop-share delivery of a pledged lot marks the covenant and memos the lien', async () => {
    const run = await createRun({ seed: 'lien-cropshare-writer' });
    const lot = cornLot('LOT-CROPSHARE', 100);
    const base: FarmState = {
      ...run.state,
      inventory: [lot, ...run.state.inventory],
      leases: {
        agreements: [
          {
            leaseId: 'LEASE-LIEN',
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
    const scheduled = invoke('settle_crop_share', base, {
      leaseId: 'LEASE-LIEN',
      lotId: lot.id,
      quantity: 40,
    });
    expect(scheduled.code).toBe('OK');
    const pledgedState = pledged(scheduled.state, lot.id);
    const settled = settleDueCropShare(pledgedState, pledgedState.clock);
    expect(
      settled.programsState?.applications?.includes(
        covenantMarkerKey(
          COVENANT_COLLATERAL_SALE_MARKER,
          settled.clock.yearIndex,
        ),
      ),
    ).toBe(true);
    const salePost = settled.ledger.postings.find((posting) =>
      posting.memo.startsWith('Crop-share delivery'),
    );
    expect(salePost?.memo).toContain(`[lien pledge:${lot.id} active]`);
  });

  test('trade_with_neighbour refuses a pledged lot', async () => {
    const run = await createRun({ seed: 'lien-neighbour' });
    const neighbour = run.state.neighbours?.[0];
    if (neighbour === undefined) throw new Error('neighbour missing');
    const lot = run.state.inventory.find(
      (candidate) => candidate.productId === 'diesel',
    );
    if (lot === undefined) throw new Error('diesel lot missing');
    const state = pledged(run.state, lot.id);
    const result = invoke(
      'trade_with_neighbour',
      state,
      {
        action: 'sell',
        neighbourId: neighbour.id,
        product: lot.productId,
        quantity: 1,
      },
      { catalog: run.catalog },
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.state).toBe(state);
  });

  test('settle_negotiated_sale refuses a pledged subject lot', async () => {
    const run = await createRun({ seed: 'lien-negotiated' });
    const lot = cornLot('LOT-NEGOTIATED');
    const base: FarmState = {
      ...run.state,
      inventory: [lot],
      negotiation: {
        sessions: [
          {
            id: 'N-LIEN',
            counterpartyId: 'spot_elevator',
            counterpartyKind: 'buyer',
            subjectKind: 'output',
            status: 'accepted',
            openedYearIndex: 0,
            openedDay: 1,
            maxRounds: 4,
            subjectId: lot.id,
            offers: [acceptedOffer(500, 10)],
          },
        ],
      },
    };
    const result = invoke(
      'settle_negotiated_sale',
      pledged(base, lot.id),
      { sessionId: 'N-LIEN' },
      {},
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('a covenant-breach step-up raises the quoted operating-line rate', async () => {
    const run = await createRun({ seed: 'lien-step-up' });
    const before = operatingLineRateBps(run.state);
    const stepped: FarmState = {
      ...run.state,
      programsState: {
        applications: run.state.programsState?.applications ?? [],
        funds: {
          ...(run.state.programsState?.funds ?? {}),
          lender_spread_step_up_pts: 1,
        },
      },
    };
    const after = operatingLineRateBps(stepped);
    expect(after).toBeGreaterThan(before);
    expect(after).toBeLessThanOrEqual(1075);
  });
});
