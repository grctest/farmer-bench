/**
 * Lime work-order creation (split from `registry-work-orders.ts` for the
 * 1,250-line file-size gate). Pure move with re-export; no behavior change.
 */
import {
  applyLime,
  LIME_NEUTRAL_PH,
  LIME_SATURATION_TONS_PER_ACRE,
  LIME_TON_KG,
  LIME_TON_LB,
  PH_OPTIMAL_BAND,
} from '../engine/soil.ts';
import { limeStaleStatus } from '../engine/soil-grading.ts';
import { soilTestResultAvailable } from '../engine/soil-test.ts';
import { limeRecommendationTonsPerAcre } from '../engine/soil-variable-rate.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { acresForZoneCreate } from './registry-work-order-zones.ts';
import {
  createOperationWorkOrder,
  maybeActivateCropWorkOrder,
  reservedInventoryQuantity,
} from './registry-work-orders.ts';

export const LIME_HOPPER_CAPACITY_KG = 400;
export const LIME_PH_CEILING = PH_OPTIMAL_BAND.max;
/** Lower edge of the full-credit pH band; above it lime is advisory only. */
export const LIME_SUFFICIENCY_PH_MIN = PH_OPTIMAL_BAND.min;
export const LIME_VRA_TARGET_PH = LIME_NEUTRAL_PH;

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
/** Creates a lime work order backed by delivered lime inventory (tons). */
export function createLimeWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  const productId =
    stringArgAny(input, 'productId', 'product_id', 'product') || 'lime';
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (
    product === undefined ||
    product.category !== 'soil_amendment' ||
    product.base_price.unit !== 't'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason: 'liming requires a soil-amendment product priced per ton',
      },
    };
  }
  const rateValue =
    input['tonsPerAcre'] ??
    input['rateTonsPerAcre'] ??
    input['rate_t_ac'] ??
    input['tons_per_acre'];
  if (
    typeof rateValue !== 'number' ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0 ||
    rateValue > 10
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'tonsPerAcre',
        reason: 'rate must be within (0, 10] t/ac',
      },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope lime to zone acres.
  const limeZones = acresForZoneCreate(field, input);
  if (limeZones.error !== undefined) {
    return { state, code: limeZones.error.code, data: limeZones.error.data };
  }
  const acres = limeZones.acres;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const requestedTons = rateValue * acres;
  const hopperLoads = Math.max(
    1,
    Math.ceil((requestedTons * 1000) / LIME_HOPPER_CAPACITY_KG),
  );
  const availableTons = state.inventory
    .filter((lot) => lot.productId === productId && lot.unit === 't')
    .reduce((total, lot) => total + lot.quantity, 0);
  const reservedTons = reservedInventoryQuantity(state, (effect) =>
    effect.kind === 'lime_soil' ? effect.tonsPerAcre : null,
  );
  if (requestedTons + reservedTons > availableTons + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        productId,
        requestedTons,
        reservedTons,
        availableTons,
        enablingTool: 'order_input',
      },
    };
  }
  // Lime-capable spreader: the gate resolves an owned unit against the
  // catalog and requires the factory kit. There is no caller-optional legacy
  // path: without a kitted spreader the full sufficiency benefit cannot be
  // booked, so the load is refused before any inventory or ledger mutation.
  // The caller must name the unit, but a farm that already owns a kitted
  // spreader is told which one to pass instead of being sent to buy one.
  const requestedSpreaderId = stringArgAny(input, 'spreaderId', 'spreader_id');
  const limeIncorporationRaw =
    input['incorporationPlanned'] ?? input['incorporation_planned'];
  const ownedKittedSpreaderIds = state.machinery.machines
    .filter(
      (machine) =>
        machine.configure?.installedOptions?.includes('lime_spreader_kit') ===
        true,
    )
    .map((machine) => machine.machineId)
    .sort();
  const limeSpreaderId = requestedSpreaderId;
  const spreaderMachine =
    limeSpreaderId.length > 0
      ? state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === limeSpreaderId ||
            candidate.equipmentId === limeSpreaderId,
        )
      : undefined;
  const catalogMachine = context?.catalog?.equipment.machines.find(
    (candidate) =>
      candidate.id === (spreaderMachine?.equipmentId ?? limeSpreaderId) ||
      candidate.id === limeSpreaderId,
  );
  const spreaderDenied = (
    reason: string,
    enablingTool: 'buy_machine' | 'configure_machine' | 'apply_lime',
  ): ToolInvocationResult => ({
    state,
    code: 'LIME_SPREADER_REQUIRED',
    data: {
      spreaderId: limeSpreaderId.length > 0 ? limeSpreaderId : null,
      reason,
      enablingTool,
      ...(limeSpreaderId.length === 0 && ownedKittedSpreaderIds.length > 0
        ? {
            enablingArgs: { spreaderId: ownedKittedSpreaderIds[0] },
            ownedKittedSpreaderIds,
          }
        : {}),
    },
  });
  if (spreaderMachine === undefined) {
    return spreaderDenied(
      ownedKittedSpreaderIds.length === 0
        ? 'lime requires an owned lime-capable spreader'
        : `lime requires spreaderId: name the owned kitted spreader (${ownedKittedSpreaderIds.join(', ')})`,
      ownedKittedSpreaderIds.length === 0 ? 'buy_machine' : 'apply_lime',
    );
  }
  if (
    catalogMachine === undefined ||
    catalogMachine.kind !== 'spreader' ||
    !catalogMachine.capabilities.includes('fertilize')
  ) {
    return spreaderDenied(
      'lime requires a spreader with the fertilize capability',
      'buy_machine',
    );
  }
  if (
    !spreaderMachine.configure?.installedOptions?.includes('lime_spreader_kit')
  ) {
    return spreaderDenied(
      'lime requires the lime_spreader_kit factory option',
      'configure_machine',
    );
  }
  // Staleness is resolved before the booking gate: a stale lime record is an
  // agronomic signal the booking refuses on, not a cosmetic warning.
  const limeStaleness =
    field.lime !== undefined && field.lime.status !== 'none'
      ? (() => {
          const latestSoilTest = field.soilTests?.at(-1)?.availableAt;
          return limeStaleStatus({
            status: field.lime.status,
            ...(field.lime.appliedYearIndex === undefined
              ? {}
              : { appliedYearIndex: field.lime.appliedYearIndex }),
            ...(field.lime.appliedDay === undefined
              ? {}
              : { appliedDay: field.lime.appliedDay }),
            clockYearIndex: state.clock.yearIndex,
            clockDay: state.clock.day,
            ...(latestSoilTest === undefined
              ? {}
              : {
                  lastSoilTestYearIndex: latestSoilTest.yearIndex,
                  lastSoilTestDay: latestSoilTest.day,
                }),
          });
        })()
      : undefined;
  // A zone-scoped pass is judged on that zone's pH when a management-zone
  // readout exists; otherwise the whole-field scalar is the authority.
  const zonePh =
    limeZones.zoneId === undefined
      ? undefined
      : field.managementZones?.find((zone) => zone.id === limeZones.zoneId)?.ph;
  const effectivePh = typeof zonePh === 'number' ? zonePh : field.soil.ph;
  if (effectivePh >= LIME_PH_CEILING) {
    return {
      state,
      code: 'LIME_AGRONOMIC_WINDOW_CLOSED',
      data: {
        fieldId,
        ph: effectivePh,
        ceilingPh: LIME_PH_CEILING,
        reason:
          'field pH is already above the lime ceiling; lime would lower it',
        enablingTool: 'get_soil_status',
      },
    };
  }
  if (effectivePh >= LIME_SUFFICIENCY_PH_MIN) {
    return {
      state,
      code: 'LIME_AGRONOMIC_WINDOW_CLOSED',
      data: {
        fieldId,
        ph: effectivePh,
        sufficientPhMin: LIME_SUFFICIENCY_PH_MIN,
        ceilingPh: LIME_PH_CEILING,
        reason:
          'field pH is already inside the sufficiency band; lime buys no yield correction',
        enablingTool: 'get_soil_status',
        ...(limeStaleness?.stale === true
          ? { limeStale: true, staleReason: limeStaleness.reason }
          : {}),
      },
    };
  }
  // Hopper capacity is a real per-pass tonnage cap: a single order covers at
  // most one 400 kg hopper load. Larger passes must be booked as multiple
  // orders (zone-scoped or smaller acreage) so the load count is not a stamp.
  const requestedKg = requestedTons * 1000;
  if (requestedKg > LIME_HOPPER_CAPACITY_KG + 1e-9) {
    const maxAcresAtRate =
      Math.floor((LIME_HOPPER_CAPACITY_KG / 1000 / rateValue) * 1e4) / 1e4;
    return {
      state,
      code: 'LIME_HOPPER_CAPACITY_EXCEEDED',
      data: {
        fieldId,
        requestedTons,
        requestedKg,
        limeHopperCapacityKg: LIME_HOPPER_CAPACITY_KG,
        hopperLoads,
        maxTonsPerOrder: LIME_HOPPER_CAPACITY_KG / 1000,
        maxAcresAtRate,
        enablingTool: 'apply_lime',
        enablingArgs: { acres: maxAcresAtRate },
        reason: `one lime order covers at most ${LIME_HOPPER_CAPACITY_KG} kg (${LIME_HOPPER_CAPACITY_KG / 1000} t); split into ${hopperLoads} hopper-load orders`,
      },
    };
  }
  // An omitted incorporation flag is a surface pass: only ~30% of the pH
  // correction is credited now, full credit needs an explicit incorporation.
  const incorporationPlanned =
    typeof limeIncorporationRaw === 'boolean' ? limeIncorporationRaw : false;
  const limeOrder = createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'lime_soil',
      tonsPerAcre: rateValue,
      hopperLoads,
      spreaderId: limeSpreaderId,
      incorporationPlanned,
    },
    context?.catalog?.equipment
      ? { equipment: context.catalog.equipment }
      : undefined,
  );
  if (limeOrder.code !== 'OK') return limeOrder;
  const booked = maybeActivateCropWorkOrder(input, context, limeOrder, {
    requireRunnable: true,
  });
  if (booked.code !== 'OK' && booked.code !== 'QUEUED') return booked;
  // Pre-consumption disclosure: the rate, field area, published working width
  // and the expected pH step are visible before the lime tons are spent. The
  // rate is locked once the pass completes, so a mis-set rate is not silently
  // discovered as a yield shortfall after the fact. The engine scales the pH
  // step to the treated share, so a zone-scoped order must preview that share
  // rather than the whole-field rate (F-LP-10).
  const treatedShare = field.acres > 0 ? acres / field.acres : 1;
  const effectiveRate = incorporationPlanned
    ? rateValue * treatedShare
    : Math.max(0.05, rateValue * 0.3) * treatedShare;
  const expectedPhDelta =
    effectiveRate <= 0
      ? 0
      : Math.round(
          (applyLime(field.soil, effectiveRate).ph - field.soil.ph) * 1000,
        ) / 1000;
  // Sufficiency is a booking gate above; the remaining advisories are
  // disclosed with the enabling tool that clears them.
  const agronomicWarnings: string[] = [];
  const agronomicEnablingTools: string[] = [];
  const hasCompletedSoilTest = (field.soilTests ?? []).some((test) =>
    soilTestResultAvailable(test, state.clock),
  );
  if (!hasCompletedSoilTest) {
    agronomicWarnings.push(
      'no completed soil test on file: the rate is not calibrated to measured pH; run soil_test for a composite-based recommendation',
    );
    agronomicEnablingTools.push('soil_test');
  }
  if (rateValue > LIME_SATURATION_TONS_PER_ACRE) {
    agronomicWarnings.push(
      `over-application: the pH response saturates at ${LIME_SATURATION_TONS_PER_ACRE} t/ac, so the extra ${Math.round((rateValue - LIME_SATURATION_TONS_PER_ACRE) * 100) / 100} t/ac buys no further pH correction and is wasted cost`,
    );
  }
  if (limeStaleness?.stale === true) {
    agronomicWarnings.push(
      `previous lime is stale (${limeStaleness.reason}); the pH correction is not trusted until a soil re-test or a fresh application`,
    );
    agronomicEnablingTools.push('soil_test');
  }
  const bookedData = asRecord(booked.data);
  const priorWarnings = Array.isArray(bookedData['warnings'])
    ? (bookedData['warnings'] as string[])
    : [];
  return {
    ...booked,
    data: {
      ...bookedData,
      ...(limeZones.ignoredArgs === undefined
        ? {}
        : { ignoredZoneAcres: limeZones.ignoredArgs }),
      tonsPerAcre: rateValue,
      fieldAcres: acres,
      hopperLoads,
      workingWidthM: catalogMachine?.working_width_m ?? null,
      limeHopperCapacityKg: LIME_HOPPER_CAPACITY_KG,
      tonDefinition: { unit: 't', lb: LIME_TON_LB, kg: LIME_TON_KG },
      incorporationPlanned,
      expectedPhDelta,
      warnings: [
        ...priorWarnings,
        `lime rate ${rateValue} t/ac is locked at completion; expected pH change ${expectedPhDelta}${incorporationPlanned ? '' : ' (surface credit only, pending incorporation)'}`,
        ...agronomicWarnings,
      ],
      ...(agronomicEnablingTools.length === 0
        ? {}
        : { agronomicEnablingTools }),
    },
  };
}

/** One zone's lime VRA outcome, including any enablingTool for a refusal. */
export interface LimeVraOrderResult {
  readonly ok: boolean;
  readonly code: string;
  readonly fieldId: string;
  readonly zoneId: string;
  readonly tonsPerAcre: number;
  readonly hopperLoads?: number;
  readonly enablingTool?: string;
  /** Advisory warnings from the priced booking (sufficiency, staleness). */
  readonly warnings?: readonly string[];
}

/**
 * Emits one priced, spreader-gated `apply_lime` work order per approved zone.
 * Rates are derived from persisted zone pH and the engine target, so a caller
 * rate cannot set the application; each refusal carries its enabling tool.
 */
export function createLimeVraWorkOrders(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  const rawZones =
    input['zoneIds'] ??
    input['zone_ids'] ??
    input['zones'] ??
    input['zoneId'] ??
    input['zone_id'];
  const zoneIds: string[] = [];
  if (Array.isArray(rawZones)) {
    for (const entry of rawZones) {
      const id =
        typeof entry === 'string'
          ? entry
          : entry !== null && typeof entry === 'object'
            ? stringArgAny(
                entry as Record<string, unknown>,
                'id',
                'zoneId',
                'zone_id',
              )
            : '';
      if (id.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'zones', reason: 'each zone needs an id' },
        };
      }
      zoneIds.push(id);
    }
  } else if (typeof rawZones === 'string' && rawZones.length > 0) {
    zoneIds.push(rawZones);
  } else {
    zoneIds.push(
      ...new Set([
        ...(field.zones ?? []).map((zone) => zone.id),
        ...(field.managementZones ?? []).map((zone) => zone.id),
      ]),
    );
  }
  if (zoneIds.length === 0 || zoneIds.length > 6) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'zones', reason: 'one to six zones required' },
    };
  }
  const spreaderId =
    stringArgAny(input, 'spreaderId', 'spreader_id') ||
    state.machinery.machines.find((machine) =>
      machine.configure?.installedOptions?.includes('lime_spreader_kit'),
    )?.machineId ||
    '';
  const known = new Set([
    ...(field.zones ?? []).map((zone) => zone.id),
    ...(field.managementZones ?? []).map((zone) => zone.id),
  ]);
  const phByZone = new Map(
    (field.managementZones ?? [])
      .filter((zone) => typeof zone.ph === 'number')
      .map((zone) => [zone.id, zone.ph as number]),
  );
  const pendingGridTest = (field.soilTests ?? []).find(
    (test) =>
      test.samplingMode === 'precision_grid' &&
      !soilTestResultAvailable(test, state.clock),
  );
  let nextState = state;
  const orders: LimeVraOrderResult[] = [];
  for (const zoneId of zoneIds) {
    if (!known.has(zoneId)) {
      orders.push({
        ok: false,
        code: 'UNKNOWN_ZONE',
        fieldId,
        zoneId,
        tonsPerAcre: 0,
      });
      continue;
    }
    if (pendingGridTest !== undefined) {
      orders.push({
        ok: false,
        code: 'SOIL_TEST_PENDING',
        fieldId,
        zoneId,
        tonsPerAcre: 0,
        enablingTool: 'get_soil_status',
      });
      continue;
    }
    const ph = phByZone.get(zoneId) ?? field.soil.ph;
    if (!Number.isFinite(ph) || ph >= LIME_PH_CEILING) {
      orders.push({
        ok: false,
        code: 'LIME_AGRONOMIC_WINDOW_CLOSED',
        fieldId,
        zoneId,
        tonsPerAcre: 0,
      });
      continue;
    }
    const tonsPerAcre = limeRecommendationTonsPerAcre({
      ph,
      targetPh: LIME_VRA_TARGET_PH,
    });
    if (tonsPerAcre <= 0) {
      orders.push({
        ok: false,
        code: 'VALIDATION_ERROR',
        fieldId,
        zoneId,
        tonsPerAcre,
      });
      continue;
    }
    const result = createLimeWorkOrder(
      nextState,
      {
        ...input,
        zones: undefined,
        zoneIds: undefined,
        zone_ids: undefined,
        zoneId,
        fieldId,
        productId: 'lime',
        spreaderId,
        rateTonsPerAcre: undefined,
        rate_t_ac: undefined,
        tons_per_acre: undefined,
        tonsPerAcre,
      },
      context,
    );
    nextState = result.state;
    const resultData = asRecord(result.data);
    const enablingTool = resultData['enablingTool'];
    const hopperLoads = resultData['hopperLoads'];
    const warnings = Array.isArray(resultData['warnings'])
      ? (resultData['warnings'] as string[])
      : undefined;
    orders.push({
      ok: result.code === 'OK' || result.code === 'QUEUED',
      code: result.code,
      fieldId,
      zoneId,
      tonsPerAcre,
      ...(typeof hopperLoads === 'number' ? { hopperLoads } : {}),
      ...(typeof enablingTool === 'string' ? { enablingTool } : {}),
      ...(warnings === undefined ? {} : { warnings }),
    });
  }
  const accepted = orders.filter((order) => order.ok).length;
  return {
    state: nextState,
    code: 'OK',
    data: {
      fieldId,
      orders,
      summary: { ok: accepted, failed: orders.length - accepted },
    },
  };
}
