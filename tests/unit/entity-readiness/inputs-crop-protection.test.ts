/** Crop-protection input readiness regressions (F-CP1..F-CP6). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  cropProtectionExpiryOrdinal,
  cropProtectionLotExpired,
  cropProtectionShelfLifeDays,
  DUPLICATE_SPRAY,
  duplicateSprayForField,
  sprayLabelPolicy,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { deliverDueInputOrders } from '../../../src/farmbench/engine/input-market.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#inputs-crop-protection]]
const catalog = await loadCatalogBundle();
const SEED = 'inputs-crop-protection';
const FIELD = 'F-001';
const PRODUCT = 'herbicide-broadleaf';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

/** Field with a corn stand and a fresh weed scouting decision on `ordinal`. */
function withWeedScout(state: FarmState, ordinal: number): FarmState {
  const yearIndex = Math.floor((ordinal - 1) / 365);
  const day = ((ordinal - 1) % 365) + 1;
  return {
    ...state,
    clock: { ...state.clock, yearIndex, day },
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              ...field.cropStand,
              cropId: 'corn',
              stage: 'vegetative',
            },
            scoutingHistory: [
              {
                id: 'SCOUT-CP',
                yearIndex,
                day,
                pressure: 0.9,
                uncertainty: 0.08,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.18,
                  currentPressure: 0.9,
                  profileId: 'waterhemp',
                },
              },
            ],
          }
        : field,
    ) as FarmState['fields'],
  };
}

/** A delivered crop-protection lot on hand (delivery posts a day-2 lot). */
function stocked(extraProducts: readonly string[] = []): FarmState {
  let state = withWeedScout(buildStartingState(catalog), 1);
  for (const product of [PRODUCT, ...extraProducts]) {
    const ordered = invoke('order_input', state, {
      product,
      quantity: 500,
    });
    if (ordered.code !== 'OK') {
      throw new Error(`order_input ${product} refused: ${ordered.code}`);
    }
    state = ordered.state;
  }
  const due = state.scheduled.filter((item) => item.kind === 'input_delivery');
  const latestDue = due.at(-1);
  const deliverDay = latestDue?.dueDay ?? 2;
  const deliverYear = latestDue?.dueYearIndex ?? 0;
  const morning = withWeedScout(state, deliverYear * 365 + deliverDay);
  return deliverDueInputOrders({
    ...morning,
    clock: { ...morning.clock, phase: 'morning' },
  });
}

function sprayLabelViolations(state: FarmState): number {
  return (
    state.extendedSystems?.compliance?.violations.filter(
      (violation) => violation.kind === 'spray_label',
    ).length ?? 0
  );
}

function bookedOrderId(before: FarmState, after: FarmState): string {
  const order = after.workOrders.find(
    (candidate) =>
      !before.workOrders.some((prior) => prior.id === candidate.id),
  );
  if (order === undefined) throw new Error('booking created no work order');
  return order.id;
}

describe('F-CP1 the rate alias shares the label-rate path', () => {
  test('rate_l_ac and rateLPerAcre book identically, with no LABEL_RATE_EXCEEDED', () => {
    const state = stocked();
    const snake = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 5,
    });
    const camel = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rateLPerAcre: 5,
    });
    expect(snake.code).toBe(camel.code);
    expect(snake.code).not.toBe('LABEL_RATE_EXCEEDED');
    // The over-label pass is priced in the standard policy, not refused.
    const snakeWarnings =
      (snake.data as { warnings?: string[] }).warnings ?? [];
    const camelWarnings =
      (camel.data as { warnings?: string[] }).warnings ?? [];
    expect(snakeWarnings).toContain('over_rate:5L/ac');
    expect(camelWarnings).toEqual(snakeWarnings);
  });

  test('an in-label rate_l_ac books and a strict over-rate is a label violation', () => {
    const state = stocked();
    const inLabel = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 2.5,
    });
    expect(inLabel.code).not.toBe('LABEL_RATE_EXCEEDED');
    const strictTicket = {
      mapRef: 'MAP-CP',
      bufferM: 20,
      stopRule: { windKphMax: 20, rainRisk: 2 },
      rateCardId: 'RC-CP',
      readBack: { confirmed: true, day: 2, operatorId: 'W-owner' },
    };
    const strictSnake = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 5,
      strict: true,
      ...strictTicket,
    });
    const strictCamel = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rateLPerAcre: 5,
      strict: true,
      ...strictTicket,
    });
    // Strict mode refuses the over-label pass through the same gate whichever
    // rate spelling the caller used.
    expect(strictSnake.code).not.toBe('OK');
    expect(strictCamel.code).toBe(strictSnake.code);
  });
});

describe('F-CP2 expiry is a delivery-stamped shelf life, not a lot-id substring', () => {
  test('delivery stamps the label shelf life ordinal on the lot', () => {
    const state = stocked();
    const lot = state.inventory.find((row) => row.productId === PRODUCT);
    if (lot === undefined) throw new Error('delivered lot missing');
    expect(lot.shelfLifeExpiresOrdinal).toBe(
      cropProtectionExpiryOrdinal(PRODUCT, 2),
    );
    expect(cropProtectionShelfLifeDays(PRODUCT)).toBe(730);
    expect(cropProtectionLotExpired(lot, 2)).toBe(false);
    expect(cropProtectionLotExpired(lot, 733)).toBe(true);
  });

  test('an in-date lot books and the same lot is refused once its shelf life ends', () => {
    const state = stocked();
    const inDate = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(inDate.code).not.toBe('EXPIRED_STOCK');
    const later = withWeedScout(state, 800);
    const refused = invoke('spray_field', later, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(refused.code).toBe('EXPIRED_STOCK');
    expect((refused.data as { lotId?: string }).lotId).toBe(
      state.inventory.find((row) => row.productId === PRODUCT)?.id,
    );
    expect(refused.state).toBe(later);
  });

  test('a legacy EXPIRED-marked lot is still refused and get_inventory discloses shelf life', () => {
    expect(cropProtectionLotExpired({ id: 'L-EXPIRED-LEGACY' }, 1)).toBe(true);
    const state = stocked();
    const rows = invoke('get_inventory', state, {}).data as Record<
      string,
      unknown
    >[];
    const row = rows.find((candidate) => candidate['productId'] === PRODUCT);
    expect(row?.['shelfLifeExpiresOrdinal']).toBe(
      cropProtectionExpiryOrdinal(PRODUCT, 2),
    );
    expect(row?.['expired']).toBe(false);
    expect(typeof row?.['shelfLifeRemainingDays']).toBe('number');
  });
});

describe('F-CP3 a live identical spray order blocks a duplicate booking', () => {
  test('a second booking of the same product is refused while the first is queued', () => {
    const state = stocked(['herbicide-grass']);
    const first = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(first.code).toBe('QUEUED');
    const second = invoke('spray_field', first.state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(second.code).toBe(DUPLICATE_SPRAY);
    expect(second.state.workOrders.length).toBe(first.state.workOrders.length);
    // A different product on the same field is still bookable.
    const other = invoke('spray_field', first.state, {
      fieldId: FIELD,
      productId: 'herbicide-grass',
      rate_l_ac: 1,
    });
    expect(other.code).not.toBe(DUPLICATE_SPRAY);
  });

  test('the predicate reads live statuses as duplicates', () => {
    const live = [
      {
        fieldId: FIELD,
        status: 'queued',
        effectData: { kind: 'spray_field', productId: PRODUCT },
      },
    ];
    expect(duplicateSprayForField(live, FIELD, PRODUCT, 1)).toBe(true);
    expect(
      duplicateSprayForField(
        [{ ...live[0], status: 'cancelled' }],
        FIELD,
        PRODUCT,
        1,
      ),
    ).toBe(false);
  });
});

describe('F-CP4 an inventory shortfall is a rejection, not a phantom queue', () => {
  test('with no stock the booking is refused INVENTORY_SHORT and creates no order', () => {
    const state = withWeedScout(buildStartingState(catalog), 1);
    const refused = invoke('spray_field', state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(refused.code).toBe('INVENTORY_SHORT');
    const data = refused.data as {
      missingL?: number;
      enablingTool?: string;
      workOrderStatus?: string;
    };
    expect(data.missingL).toBe(40);
    expect(data.enablingTool).toBe('order_input');
    expect(data.workOrderStatus).toBe('rejected');
    expect(refused.state.workOrders).toHaveLength(state.workOrders.length);
  });

  test('the same call books once the product is delivered', () => {
    const stockless = withWeedScout(buildStartingState(catalog), 1);
    const refused = invoke('spray_field', stockless, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(refused.code).toBe('INVENTORY_SHORT');
    const delivered = stocked();
    const booked = invoke('spray_field', delivered, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(booked.code).not.toBe('INVENTORY_SHORT');
  });
});

describe('F-CP5 the annual ceiling is priced under standard and blocked under strict', () => {
  test('policy classification holds for ANNUAL_RATE', () => {
    expect(sprayLabelPolicy('standard').priceOnlyReasons).toContain(
      'ANNUAL_RATE',
    );
    expect(sprayLabelPolicy('strict').hardBlockedReasons).toContain(
      'ANNUAL_RATE',
    );
  });

  test('a pass over the season ceiling books with the annual-rate warning', () => {
    const state = stocked();
    const capped: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              sprayRateYearIndex: state.clock.yearIndex,
              sprayRateByProduct: { [PRODUCT]: 5 },
            }
          : field,
      ),
    };
    const booked = invoke('spray_field', capped, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 1,
    });
    expect(booked.code).not.toBe('LABEL_VIOLATION');
    expect((booked.data as { warnings?: string[] }).warnings).toContain(
      'annual_rate_exceeded',
    );
  });
});

describe('F-CP6 expiredStockOverride only speaks for expired stock', () => {
  function completeBooking(state: FarmState, args: Record<string, unknown>) {
    const booked = invoke('spray_field', state, args);
    const id = bookedOrderId(state, booked.state);
    const order = booked.state.workOrders.find(
      (candidate) => candidate.id === id,
    );
    if (order === undefined) throw new Error('booked order missing');
    const effect = order.effectData;
    if (effect === undefined || effect.kind !== 'spray_field') {
      throw new Error('booking has no spray effect');
    }
    const done = applySprayWorkOrder(
      booked.state,
      order,
      effect,
      booked.state.clock,
      SEED,
    );
    return { booked, effect, done, id };
  }

  test('in-date stock with the override completes with no violation or notice', () => {
    const state = stocked();
    const before = sprayLabelViolations(state);
    const { done, id } = completeBooking(state, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 2.5,
      expiredStockOverride: true,
    });
    expect(
      done.notices.some((notice) => notice.id === `NOTICE-EXPIRED-STOCK-${id}`),
    ).toBe(false);
    expect(sprayLabelViolations(done)).toBe(before);
  });

  test('expired stock with the override records the violation and names the lot', () => {
    const expired = withWeedScout(stocked(), 800);
    const { booked, effect, done, id } = completeBooking(expired, {
      fieldId: FIELD,
      productId: PRODUCT,
      rate_l_ac: 2.5,
      expiredStockOverride: true,
    });
    expect(booked.code).not.toBe('EXPIRED_STOCK');
    expect(effect.expiredStockOverride).toBe(true);
    const notice = done.notices.find(
      (candidate) => candidate.id === `NOTICE-EXPIRED-STOCK-${id}`,
    );
    expect(notice?.code).toBe('EXPIRED_STOCK_APPLIED');
    const expiredLot = expired.inventory.find(
      (row) => row.productId === PRODUCT,
    );
    expect(notice?.message).toContain(expiredLot?.id ?? 'missing lot');
  });
});
