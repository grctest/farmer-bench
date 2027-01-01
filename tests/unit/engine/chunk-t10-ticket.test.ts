/**
 * T10 — spray tickets an auditor could read.
 *
 * Specified + read-back tickets beat blank ones on drift odds and audit
 * outcome; a worked-through stop breach prices via the complaint path;
 * zoneId passes through on zoned orders.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createNeighbourState } from '../../../src/farmbench/engine/community.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { compileInspectionPacket } from '../../../src/farmbench/engine/labour-management.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applySprayTicketDriftTerm,
  priceSprayStopBreach,
  SPRAY_TICKET_COMPLETE_DRIFT_FACTOR,
  scoreSprayTicketInstruction,
  sprayTicketCompleteness,
  sprayTicketDriftMultiplier,
  sprayTicketReworkHours,
  sprayTicketsForAudit,
} from '../../../src/farmbench/engine/spray-ticket-terms.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { createSprayWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const SEED = 't10-ticket';

/** State with spray inventory on hand. */
async function stocked() {
  const catalog = await loadCatalogBundle();
  const run = await createRun({ seed: SEED, catalog });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const state: FarmState = {
    ...run.state,
    inventory: [
      ...run.state.inventory,
      {
        id: 'L-T10-HERB',
        productId: 'herbicide-broadleaf',
        quantity: 1_000,
        unit: 'L',
        valueCents: 50_000,
      },
    ],
  };
  return { catalog, state, field };
}

/** Specified ticket args (map/buffer/stop-rule/rate-card/read-back). */
function specifiedArgs(fieldId: string) {
  return {
    fieldId,
    productId: 'herbicide-broadleaf',
    rateLPerAcre: 1.0,
    mapRef: 'MAP-7',
    bufferM: 10,
    distanceToSensitiveM: 100,
    stopRule: { windKphMax: 20, rainRisk: 2 },
    rateCardId: 'RC-3',
    readBack: { confirmed: true, day: 120, operatorId: 'W-owner' },
  };
}

// @lat: [[unit-engine#Engine unit tests#ticket booking: specified persists, blank books and runs]]
describe('ticket booking: specified persists, blank books and runs', () => {
  test('specified ticket persists every field on the effect', async () => {
    const { catalog, state, field } = await stocked();
    const booked = createSprayWorkOrder(state, specifiedArgs(field.id), {
      catalog,
      seed: SEED,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.data as WorkOrderState;
    expect(order.effectData).toMatchObject({
      kind: 'spray_field',
      mapRef: 'MAP-7',
      // A ticket buffer is reconciled up to the label's required setback.
      bufferM: 15,
      stopRule: { windKphMax: 20, rainRisk: 2 },
      rateCardId: 'RC-3',
      readBack: { confirmed: true, day: 120, operatorId: 'W-owner' },
    });
    expect(
      sprayTicketCompleteness(
        order.effectData?.kind === 'spray_field' ? order.effectData : undefined,
      ),
    ).toMatchObject({
      complete: true,
      presentCount: 5,
      readBackConfirmed: true,
    });
  });

  test('blank ticket books and runs: never refused, no ticket keys', async () => {
    const { catalog, state, field } = await stocked();
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1.0,
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.data as WorkOrderState;
    expect(order.effectData?.kind).toBe('spray_field');
    const effect = order.effectData as Record<string, unknown>;
    for (const key of [
      'mapRef',
      'bufferM',
      'stopRule',
      'rateCardId',
      'readBack',
    ]) {
      expect(key in effect).toBe(false);
    }
    expect(
      sprayTicketCompleteness(
        order.effectData?.kind === 'spray_field' ? order.effectData : undefined,
      ).complete,
    ).toBe(false);
  });

  test('zoneId passes through on zoned orders for the audit', async () => {
    const { catalog, state, field } = await stocked();
    const zoneAcres = Math.max(1, Math.floor(field.acres / 4));
    const booked = createSprayWorkOrder(
      state,
      { ...specifiedArgs(field.id), zoneId: 'Z-T10', zoneAcres },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.data as WorkOrderState;
    expect(order.zoneId).toBe('Z-T10');
    const tickets = sprayTicketsForAudit([order]);
    expect(tickets).toHaveLength(1);
    expect(tickets[0]).toMatchObject({
      orderId: order.id,
      fieldId: field.id,
      zoneId: 'Z-T10',
      complete: true,
      readBackConfirmed: true,
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#precision pays, vagueness costs (chore mirror, no second grader)]]
describe('precision pays, vagueness costs (chore mirror, no second grader)', () => {
  test('specified + read-back beats blank on drift odds', () => {
    const specified = specifiedArgs('F-001');
    const multiplierSpecified = sprayTicketDriftMultiplier({
      instructionText:
        'Spray F-001 north half at 1 L/ac, stop when wind tops 20 kph.',
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        mapRef: specified.mapRef,
        bufferM: specified.bufferM,
        stopRule: specified.stopRule,
        rateCardId: specified.rateCardId,
        readBack: { confirmed: true, day: 120, operatorId: 'W-owner' },
      },
    });
    expect(multiplierSpecified).toBe(SPRAY_TICKET_COMPLETE_DRIFT_FACTOR);
    const multiplierBlank = sprayTicketDriftMultiplier({
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    });
    expect(multiplierBlank).toBeGreaterThan(multiplierSpecified);
    const good = applySprayTicketDriftTerm({
      baseProbability: 0.4,
      instructionText:
        'Spray F-001 north half at 1 L/ac, stop when wind tops 20 kph.',
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        mapRef: 'MAP-7',
        bufferM: 10,
        stopRule: { windKphMax: 20, rainRisk: 2 },
        rateCardId: 'RC-3',
        readBack: { confirmed: true },
      },
    });
    const bad = applySprayTicketDriftTerm({
      baseProbability: 0.4,
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    });
    expect(good.probability).toBe(0.2);
    expect(bad.probability).toBe(0.6);
    expect(good.probability).toBeLessThan(bad.probability);
  });

  test('instruction scoring mirrors the chore path (too_short + no_stop_rule)', () => {
    const blank = scoreSprayTicketInstruction({
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    });
    expect(blank.quality).toBe('vague');
    expect(blank.reasons).toContain('too_short');
    expect(blank.reasons).toContain('no_stop_rule');
    const specified = scoreSprayTicketInstruction({
      instructionText:
        'Spray F-001 north half at 1 L/ac, stop when wind tops 20 kph.',
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        stopRule: { windKphMax: 20, rainRisk: 2 },
      },
    });
    expect(specified.quality).toBe('specific');
    expect(specified.reasons).toEqual([]);
  });

  test('vague tickets draw seeded rework hours; specific tickets cost none', () => {
    expect(
      sprayTicketReworkHours({
        seed: SEED,
        yearIndex: 0,
        day: 120,
        orderId: 'WO-1',
        vague: false,
      }),
    ).toBe(0);
    const first = sprayTicketReworkHours({
      seed: SEED,
      yearIndex: 0,
      day: 120,
      orderId: 'WO-1',
      vague: true,
    });
    const second = sprayTicketReworkHours({
      seed: SEED,
      yearIndex: 0,
      day: 120,
      orderId: 'WO-1',
      vague: true,
    });
    expect(first).toBe(second);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThanOrEqual(2);
  });
});

// @lat: [[unit-engine#Engine unit tests#stop rules bite via the existing complaint path]]
describe('stop rules bite via the existing complaint path', () => {
  test('worked-through wind breach records one stop-breach violation and a complaint', async () => {
    const { catalog, state, field } = await stocked();
    const booked = createSprayWorkOrder(
      state,
      { ...specifiedArgs(field.id), stopRule: { windKphMax: 5, rainRisk: 50 } },
      { catalog, seed: 'drift-0' },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const day = 121;
    const ticks = (day - 1) * 4 + 1;
    const order = {
      ...(booked.data as WorkOrderState),
      id: 'WO-X',
      lastProgressTick: ticks,
    };
    const effect =
      order.effectData?.kind === 'spray_field' ? order.effectData : undefined;
    if (effect === undefined) throw new Error('missing spray effect');
    const downwind: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, day, phase: 'afternoon' as const, ticks },
      neighbours: [
        createNeighbourState({
          id: 'N1',
          name: 'Downwind Farm',
          kind: 'farm',
          distanceKm: 0.5,
          bearing: 'north',
          sensitiveCrop: true,
        }),
      ],
    };
    const violationsBefore =
      downwind.extendedSystems?.compliance?.violations?.length ?? 0;
    const priced = priceSprayStopBreach({
      state: downwind,
      order,
      field,
      effectData: effect,
      completedClock: downwind.clock,
      seed: 'drift-0',
      weather: { windKph: 40, precipMm: 0 },
    });
    expect(priced.breached).toBe(true);
    expect(priced.reasons).toContain('wind');
    expect(priced.stopCostHours).toBeGreaterThan(0);
    const violationsAfter =
      priced.state.extendedSystems?.compliance?.violations?.length ?? 0;
    // One breach, one violation: `spray_stop_breach` is the single owner and
    // the Night sweep dedupes on the same field/day.
    expect(violationsAfter).toBe(violationsBefore + 1);
    const newKinds = (
      priced.state.extendedSystems?.compliance?.violations ?? []
    )
      .slice(violationsBefore)
      .map((entry) => entry.kind);
    expect(newKinds).toEqual(['spray_stop_breach']);
    expect(
      priced.state.extendedSystems?.compliance?.violations?.at(-1),
    ).toMatchObject({ kind: 'spray_stop_breach', fieldId: field.id });
    // The worked-through pass rides the existing drift-complaint path.
    expect(priced.state.neighbours?.[0]?.complaints).toBe(1);
    expect(
      priced.state.notices.some(
        (notice) => notice.code === 'SPRAY_DRIFT_COMPLAINT',
      ),
    ).toBe(true);
  });

  test('clean weather returns the state untouched', async () => {
    const { catalog, state, field } = await stocked();
    const booked = createSprayWorkOrder(state, specifiedArgs(field.id), {
      catalog,
      seed: SEED,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.data as WorkOrderState;
    const effect =
      order.effectData?.kind === 'spray_field' ? order.effectData : undefined;
    if (effect === undefined) throw new Error('missing spray effect');
    const priced = priceSprayStopBreach({
      state: booked.state,
      order,
      field,
      effectData: effect,
      completedClock: booked.state.clock,
      seed: SEED,
      weather: { windKph: 5, precipMm: 0 },
    });
    expect(priced.breached).toBe(false);
    expect(priced.reasons).toEqual([]);
    expect(priced.state).toBe(booked.state);
    expect(priced.stopCostHours).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#audit linkage: complete lifts, blank drags, cert core untouched]]
describe('audit linkage: complete lifts, blank drags, cert core untouched', () => {
  test('packet spray summary orders tickets; entries and ready never move', async () => {
    const { catalog, state } = await stocked();
    const definitions = catalog.certifications.certifications;
    const plain = compileInspectionPacket(state, definitions, state.clock);
    expect(plain.spray).toMatchObject({ total: 0, lift: 0 });
    const specifiedPacket = compileInspectionPacket(
      state,
      definitions,
      state.clock,
      [
        {
          orderId: 'WO-1',
          fieldId: 'F-001',
          zoneId: 'Z-T10',
          complete: true,
          readBackConfirmed: true,
          fieldsPresent: 5,
        },
      ],
    );
    const blankPacket = compileInspectionPacket(
      state,
      definitions,
      state.clock,
      [
        {
          orderId: 'WO-2',
          fieldId: 'F-001',
          complete: false,
          readBackConfirmed: false,
          fieldsPresent: 0,
        },
      ],
    );
    expect(specifiedPacket.spray.lift).toBe(1);
    expect(blankPacket.spray.lift).toBe(-1);
    expect(specifiedPacket.spray.lift).toBeGreaterThan(blankPacket.spray.lift);
    expect(specifiedPacket.spray.zoned).toBe(1);
    expect(blankPacket.spray.zoned).toBe(0);
    // Read-only: the certification entries and ready rule never move.
    expect(specifiedPacket.entries).toEqual(plain.entries);
    expect(blankPacket.entries).toEqual(plain.entries);
    expect(specifiedPacket.ready).toBe(plain.ready);
    expect(blankPacket.ready).toBe(plain.ready);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SPRAY_TICKET_COMPLETE_DRIFT_FACTOR).not.toBeAny();
expectTypeOf(applySprayTicketDriftTerm).not.toBeAny();
expectTypeOf(compileInspectionPacket).not.toBeAny();
expectTypeOf(createNeighbourState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSprayWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(priceSprayStopBreach).not.toBeAny();
expectTypeOf(scoreSprayTicketInstruction).not.toBeAny();
expectTypeOf(sprayTicketCompleteness).not.toBeAny();
expectTypeOf(sprayTicketDriftMultiplier).not.toBeAny();
expectTypeOf(sprayTicketReworkHours).not.toBeAny();
expectTypeOf(sprayTicketsForAudit).not.toBeAny();
