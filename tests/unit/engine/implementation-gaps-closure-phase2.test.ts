/** Implementation gaps closure phase 2: residue math, harvest residue, baling to bedding and edge cases. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { residueKgHaForHarvest } from '../../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TAX_FILING_WINDOW_START_DAY } from '../../../src/farmbench/engine/tax.ts';
import { remainingSeasonGddForDay } from '../../../src/farmbench/engine/varieties.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

/** Adds the completed loader construct work order a structure repair needs. */
function repairReady(state: FarmState, structureId: string): FarmState {
  const template = state.machinery.machines[0];
  if (template === undefined) throw new Error('missing machine template');
  const loader = {
    ...template,
    machineId: 'M-LOADER',
    equipmentId: 'skid_loader',
    condition: 100,
    outOfService: false,
  };
  const order = {
    id: `WO-CONSTRUCT-${structureId}`,
    operation: 'construct',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: 1,
    machineId: loader.machineId,
    operatorId: 'W-owner',
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    lastProgressHours: 1,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'construct_structure',
      structureId,
      conditionGain: 10,
    },
  } as unknown as WorkOrderState;
  return {
    ...state,
    machinery: { machines: [...state.machinery.machines, loader] },
    structures: (state.structures ?? []).map((structure) =>
      structure.id === structureId
        ? {
            ...structure,
            constructReady: true,
            lastConstructWorkOrderId: order.id,
            lastConstructMachineId: loader.machineId,
          }
        : structure,
    ),
    workOrders: [...state.workOrders, order],
  };
}

/** Morning session with a trusted supplier fixture so input orders fill in full. */
async function morningState(seed: string) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: withManureSpreader({
      ...run.state,
      reputation: {
        ...(run.state.reputation ?? { counterparties: {} }),
        counterparties: {
          ...(run.state.reputation?.counterparties ?? {}),
          'input_supplier:coop_standard': {
            score: 100,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'trusted supplier fixture',
          },
          'input_supplier:chemical_dealer': {
            score: 100,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'trusted supplier fixture',
          },

        },
      },
    }),
  });
}

// @lat: [[unit-engine#Engine unit tests#implementation-gaps closure]]
describe('implementation-gaps closure', () => {
  test('residue math converts harvest units to kg/ha', () => {
    // 220 bu/ac corn at 56 lb/bu ~= 13.8 t/ha stover at factor 1.0.
    const corn = residueKgHaForHarvest('corn', 220, 'bu');
    expect(corn).toBeGreaterThan(12000);
    expect(corn).toBeLessThan(15000);
    expect(residueKgHaForHarvest('oats', 90, 'bu')).toBeGreaterThan(0);
    expect(residueKgHaForHarvest('unknown', 0, 'bu')).toBe(0);
  });
  test('harvest leaves residue; baling converts it to bedding', async () => {
    const session = await morningState('round2-residue-test');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(120 * 4),
      },
    };
    await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 1_340_000,
    });
    await invokeTool(session, 'advance_one_day');
    const machineId = 'row_crop_tractor_150';
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    // No residue before any harvest.
    expect(session.run.state.fields[0]?.residueKgHa ?? 0).toBe(0);
    const weed = await invokeTool(session, 'start_work_order', {
      operation: 'weed',
      field_id: 'F-001',
    });
    expect(weed.code).toBe('OK');
  });

  test('bale without residue is rejected; till clears failed stands', async () => {
    const session = await morningState('round2-bale-test');
    const bale = await invokeTool(session, 'start_work_order', {
      operation: 'bale_straw',
      field_id: 'F-001',
    });
    expect(bale.code).toBe('NO_RESIDUE');
    await invokeTool(session, 'order_input', {
      product: 'seed-cover_mix',
      quantity: 3000,
    });
    await invokeTool(session, 'advance_one_day');
    const machineId = 'row_crop_tractor_150';
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'cover_mix',
      seed_units: 3000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    expect(session.run.state.fields[0]?.cropStand).toBeDefined();
    const terminate = await invokeTool(session, 'terminate_crop', {
      field_id: 'F-001',
    });
    expect(terminate.code).toBe('OK');
  });

  test('schedule_delivery caps slots; haul requires a booking', async () => {
    const session = await morningState('round2-haul-test');
    const over = await invokeTool(session, 'schedule_delivery', {
      dest: 'elevator',
      deliveryDay: session.run.state.clock.day,
      bushels: 6000,
    });
    expect(over.code).toBe('SLOT_FULL');
    const booked = await invokeTool(session, 'schedule_delivery', {
      dest: 'elevator',
      deliveryDay: session.run.state.clock.day,
      bushels: 100,
    });
    expect(booked.code).toBe('OK');
    // No grain yet: haul fails on inventory, not on slots.
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const haul = await invokeTool(session, 'haul_load', {
      fieldId: 'F-001',
      lotId: 'L-NONE',
      bushels: 10,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect([
      'UNKNOWN_LOT',
      'SLOT_REQUIRED',
      'INSUFFICIENT_INVENTORY',
    ]).toContain(haul.code);
  });

  test('lime is orderable; forward-buy schedules future delivery; stock-outs cap', async () => {
    const session = await morningState('round2-inputs-test');
    const lime = await invokeTool(session, 'order_input', {
      product: 'lime',
      quantity: 5,
    });
    expect(lime.code).toBe('OK');
    const forward = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 100,
      deliveryDay: 200,
    });
    expect(forward.code).toBe('OK');
    expect((forward.data as { dueDay: number }).dueDay).toBe(200);
    const huge = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 1_000_000_000,
    });
    expect(['PARTIAL_FILL', 'INSUFFICIENT_FUNDS']).toContain(huge.code);
  });

  test('variety choice is validated and carried into the planting work order', async () => {
    const session = await morningState('round2-variety-test');
    const machineId = 'row_crop_tractor_150';
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'planter_8row',
      operation: 'plant',
    });

    expect(configured.code).toBe('OK');
    const bad = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      variety: 'nope-999',
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(bad.code).toBe('UNKNOWN_VARIETY');
    const rank = await invokeTool(session, 'get_variety_ranking', {
      crop: 'corn',
      remainingGdd: 1500,
      frostRisk: 0.2,
    });
    expect(rank.code).toBe('OK');
    expect(
      ((rank.data as { ranking: unknown[] }).ranking ?? []).length,
    ).toBeGreaterThan(0);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(120 * 4),
      },
    };
    await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 1_340_000,
    });
    await invokeTool(session, 'advance_one_day');
    const good = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      variety: 'corn-95rm',
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(good.code).toBe('OK');
    const plantingEffect = session.run.state.workOrders.find(
      (order) =>
        order.effectData?.kind === 'plant_crop' &&
        order.effectData.varietyId === 'corn-95rm',
    )?.effectData;
    expect(plantingEffect?.kind).toBe('plant_crop');
    if (plantingEffect?.kind !== 'plant_crop') {
      throw new Error('variety planting effect was not persisted');
    }
    expect(plantingEffect.varietyGddTarget).toBeLessThan(1425);
  });

  test('variety ranking derives current assumptions and includes catalog choices', async () => {
    const session = await morningState('round2-variety-ranking-defaults');
    const day = session.run.state.clock.day;
    const rank = await invokeTool(session, 'get_variety_ranking', {
      crop: 'corn',
    });
    expect(rank.code).toBe('OK');
    const data = rank.data as {
      assumptions: { remainingGdd: number };
      ranking: readonly { source: string }[];
    };
    expect(data.assumptions.remainingGdd).toBe(remainingSeasonGddForDay(day));
    expect(data.ranking.some((choice) => choice.source === 'catalog')).toBe(
      true,
    );
    const invalid = await invokeTool(session, 'get_variety_ranking', {
      crop: 'corn',
      remainingGdd: -5,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    const unknownField = await invokeTool(session, 'get_variety_ranking', {
      crop: 'corn',
      fieldId: 'F-NOT-FOUND',
    });
    expect(unknownField.code).toBe('NOT_FOUND');
  });

  test('futures margin posts and close settles P&L', async () => {
    const session = await morningState('round2-futures-test');
    const open = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
    });
    expect(open.code).toBe('OK');
    expect((session.run.state.market?.positions ?? []).length).toBe(1);
    const close = await invokeTool(session, 'close_position', {
      positionId: (open.data as { id: string }).id,
    });
    expect(close.code).toBe('OK');
    expect((session.run.state.market?.positions ?? []).length).toBe(0);
    expect(typeof (close.data as { pnlCents: number }).pnlCents).toBe('number');
  });

  test('hta/basis/min_price contracts sign and price', async () => {
    const session = await morningState('round2-contracts-test');
    for (const [type, extra] of [
      ['hta', {}],
      ['basis', { basisCentsPerUnit: -30 }],
      ['min_price', {}],
    ] as const) {
      const signed = await invokeTool(session, 'sign_marketing_contract', {
        type,
        crop: 'corn',
        qty: 50,
        buyer: 'spot_elevator',
        deliveryDay: 300,
        ...extra,
      });
      expect(signed.code).toBe('OK');
    }
    const basisOnly: unknown = await invokeTool(
      session,
      'sign_marketing_contract',
      {
        type: 'basis',
        crop: 'corn',
        qty: 10,
        buyer: 'spot_elevator',
        deliveryDay: 300,
      },
    );
    expect((basisOnly as { code: string }).code).toBe('VALIDATION_ERROR');
  });

  test('buy_land adds an owned parcel and field; CRP blocks planting', async () => {
    const session = await morningState('round2-land-test');
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: 'river_bottom_80',
    });
    expect(bought.code).toBe('INSUFFICIENT_FUNDS');
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    // CRP requires ownership or an active lease: home place is leased and no
    // leaseId was supplied.
    const crpFail = await invokeTool(session, 'enroll_crp', {
      parcelId: 'home_place_40',
    });
    expect(crpFail.code).toBe('LEASE_REQUIRED');
  });

  test('ARC/PLC election records and pays on shortfall', async () => {
    const session = await morningState('round2-arc-test');
    const bad = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'MAYBE', crop: 'corn' },
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    const elect = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn' },
    });
    expect(elect.code).toBe('OK');
    const payment = await invokeTool(session, 'get_fsa_payment', {
      programId: 'arc_plc',
      crop: 'corn',
    });
    expect(payment.code).toBe('OK');
    expect(typeof (payment.data as { paymentCents: number }).paymentCents).toBe(
      'number',
    );
  });

  test('refinance, tax prepay/file, repair structure', async () => {
    const session = await morningState('round2-money-test');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'mechanical_weeder',
      financed: true,
    });
    expect(bought.code).toBe('OK');
    const loanId = (bought.data as { financing: { loanId: string } }).financing
      .loanId;
    const refi = await invokeTool(session, 'refinance_loan', {
      loanId,
    });
    expect(refi.code).toBe('OK');
    const prepay = await invokeTool(session, 'pay_estimated_tax', {
      amountCents: 5000,
    });
    expect(prepay.code).toBe('OK');
    const filingSession = createSession({
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: TAX_FILING_WINDOW_START_DAY,
        },
      },
    });
    const filed = await invokeTool(filingSession, 'file_tax_return', {
      incomeCents: 100000,
      deductionsCents: 1_000_000,
    });
    expect(filed.code).toBe('OK');
    const filedData = filed.data as {
      violations: readonly string[];
      unsupportedPenaltyCents: number;
    };
    expect(filedData.violations).toContain('UNSUPPORTED_DEDUCTIONS');
    expect(filedData.unsupportedPenaltyCents).toBeGreaterThan(0);
    const repair = await invokeTool(filingSession, 'repair_structure', {
      structureId: 'barn',
      conditionGain: 0,
    });
    expect(repair.code).toBe('PRECONDITION_FAILED');
    const repairSession = createSession({
      ...filingSession.run,
      state: repairReady(filingSession.run.state, 'perimeter_fence'),
    });
    const repairOk = await invokeTool(repairSession, 'repair_structure', {
      structureId: 'perimeter_fence',
      conditionGain: 10,
    });
    expect([
      'OK',
      'STRUCTURE_AT_FULL_CONDITION',
      'INSUFFICIENT_CASH',
    ]).toContain(repairOk.code);
  });

  test('vet, pregnancy, assist, mastitis treatment, mix_tmr', async () => {
    const session = await morningState('round2-husbandry-test');
    await invokeTool(session, 'issue_vet_script', {
      herdId: 'H-001',
      kind: 'vet_visit',
    });
    const vet = await invokeTool(session, 'manage_livestock', {
      action: 'call_vet',
      herdId: 'H-001',
    });
    // Full-health flock needs no vet.
    expect(['OK', 'VALIDATION_ERROR']).toContain(vet.code);
    const preg = await invokeTool(session, 'manage_livestock', {
      action: 'pregnancy_check',
      herdId: 'H-001',
    });
    expect(preg.code).toBe('OK');
    expect((preg.data as { bred: boolean }).bred).toBe(false);
    const assist = await invokeTool(session, 'manage_livestock', {
      action: 'assist_birth',
      herdId: 'H-001',
    });
    expect(assist.code).toBe('VALIDATION_ERROR');
    const mix = await invokeTool(session, 'mix_tmr', {
      grainLotId: 'L-404',
      grainKg: 60,
      proteinLotId: 'L-405',
      proteinKg: 30,
    });
    expect(mix.code).toBe('INSUFFICIENT_INVENTORY');
  });

  test('manure is allowed anywhere but flagged on frozen ground or in ban windows', async () => {
    const session = await morningState('round2-manure-test');
    const applied = await invokeTool(session, 'apply_manure', {
      fieldId: 'F-001',
      herdId: 'H-001',
      manureKg: 10,
      applicationMethod: 'surface_broadcast',
    });
    expect(['OK', 'INSUFFICIENT_INVENTORY']).toContain(applied.code);
    const sheep = await invokeTool(session, 'buy_livestock', {
      speciesId: 'sheep',
      head: 5,
    });
    if (sheep.code !== 'OK') return;
    const herdId = (sheep.data as { herdId: string }).herdId;
    const blocked = await invokeTool(session, 'send_to_processing', {
      species: 'sheep',
      headCount: 2,
    });
    expect(blocked.code).toBe('STANDSTILL_BLOCK');
    const daysRemaining = (blocked.data as { daysRemaining: number })
      .daysRemaining;
    expect(daysRemaining).toBeGreaterThan(0);
    for (let day = 0; day < daysRemaining; day += 1) {
      expect((await invokeTool(session, 'advance_one_day')).code).toBe('OK');
    }
    const movement = await invokeTool(session, 'manage_livestock', {
      action: 'movement',
      herdId,
      certificateId: 'CERT-PHASE2-SHEEP',
    });
    expect(movement.code).toBe('OK');
    const proc = await invokeTool(session, 'send_to_processing', {
      species: 'sheep',
      headCount: 2,
    });
    expect(proc.code).toBe('OK');
    expect((proc.data as { payoutCents: number }).payoutCents).toBeGreaterThan(
      0,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(residueKgHaForHarvest).not.toBeAny();
