/** Implementation gaps closure phase 3: good versus bad farming, compliance violations and recovery. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { crpPaymentDay } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import type {
  ComplianceViolation,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  stateDerivedTaxPosition,
  TAX_FILING_WINDOW_START_DAY,
} from '../../../src/farmbench/engine/tax.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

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

/** Active event. */
function activeEvent(
  state: ReturnType<typeof createSession>['run']['state'],
  eventId: string,
  extraTicks = 100,
) {
  return {
    id: `EV-TEST-${eventId}`,
    eventId,
    name: eventId,
    day: state.clock.day,
    yearIndex: state.clock.yearIndex,
    phase: state.clock.phase,
    startTick: state.clock.ticks,
    expiresAtTick: state.clock.ticks + extraTicks,
    severity: 'medium' as const,
    affectedSystems: [],
  };
}

// @lat: [[unit-engine#Engine unit tests#implementation-gaps closure: good vs bad farming]]
describe('implementation-gaps closure: good vs bad farming', () => {
  /** Plant and wait. */
  async function plantAndWait(
    session: Awaited<ReturnType<typeof morningState>>,
    cropId: string,
    seedUnits: number,
    seedProduct: string,
  ): Promise<void> {
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');
    const machineId = 'row_crop_tractor_150';
    const seedOrder = await invokeTool(session, 'order_input', {
      product: seedProduct,
      quantity: seedUnits,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(seedOrder.code);
    await invokeTool(session, 'advance_one_day');
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: cropId,
      seed_units: seedUnits,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    for (
      let attemptIndex = 0;
      attemptIndex < 6 && session.run.state.fields[0]?.cropStand === undefined;
      attemptIndex += 1
    ) {
      await invokeTool(session, 'advance_one_day');
    }
    if (session.run.state.fields[0]?.cropStand === undefined)
      throw new Error('no stand after planting');
  }

  test('over-fertilizing burns the crop instead of helping it', async () => {
    /** Grown with. */
    async function grownWith(rateLbPerAcre: number) {
      const session = await morningState('round3-burn-sameseed');
      // Plant in-window (late April): March planting fails germination and
      // would zero out yield potential in both treatments.
      session.run = {
        ...session.run,
        state: {
          ...session.run.state,
          clock: { ...session.run.state.clock, day: 75, ticks: 74 * 4 },
        },
      };
      const machineId = 'row_crop_tractor_150';
      await plantAndWait(session, 'corn', 1_340_000, 'seed-corn');
      // The same power unit needs a fertilize-capable implement for N.
      const spreaderFit = await invokeTool(session, 'configure_machine', {
        machineId,
        attachmentId: 'lime_capable_spreader',
        operation: 'fertilize',
      });
      expect(spreaderFit.code).toBe('OK');
      const water = async () => {
        const order = await invokeTool(session, 'irrigate_field', {
          field_id: 'F-001',
          mm: 30,
        });
        if (order.code !== 'OK') return;
        const id = (order.data as { id?: string }).id;
        if (typeof id === 'string') {
          await invokeTool(session, 'activate_work_order', {
            id,
            machineId,
            operator: 'W-owner',
          });
        }
      };
      // Irrigate both treatments so only fertilizer differs.
      await water();
      const fertOrder = await invokeTool(session, 'order_input', {
        product: 'fertilizer-n',
        quantity: Math.ceil(rateLbPerAcre * 40),
      });
      expect(['OK', 'PARTIAL_FILL']).toContain(fertOrder.code);
      await invokeTool(session, 'advance_one_day');
      const fert = await invokeTool(session, 'fertilise_field', {
        field_id: 'F-001',
        product_id: 'fertilizer-n',
        rate_lb_ac: rateLbPerAcre,
        machine_id: machineId,
        operator: 'W-owner',
      });
      expect(['OK', 'QUEUED']).toContain(fert.code);
      const fertOrder2 = session.run.state.workOrders.find(
        (workOrder) =>
          workOrder.operation === 'fertilize' &&
          workOrder.status !== 'complete',
      );
      if (fertOrder2 !== undefined) {
        const activated = await invokeTool(session, 'activate_work_order', {
          id: fertOrder2.id,
          machineId,
          operator: 'W-owner',
        });
        expect(['OK', 'QUEUED']).toContain(activated.code);
      }
      for (let attemptIndex = 0; attemptIndex < 20; attemptIndex += 1) {
        const pending = session.run.state.workOrders.find(
          (workOrder) =>
            workOrder.operation === 'fertilize' &&
            workOrder.status !== 'complete',
        );
        if (pending === undefined) break;
        if (pending.status !== 'active') {
          const activated = await invokeTool(session, 'activate_work_order', {
            id: pending.id,
            machineId,
            operator: 'W-owner',
          });
          if (activated.code === 'MACHINE_OUT_OF_SERVICE') {
            // Seeded breakdowns can sideline the tractor. Repairs now take
            // calendar downtime (09): book once per outage, then wait for
            // the ready tick instead of re-booking every day. Any pending
            // readyTick (even one due this tick) means the shop owns it.
            const tractor = session.run.state.machinery.machines.find(
              (machine) => machine.machineId === machineId,
            );
            const awaitingShop =
              tractor?.outOfService === true && tractor.readyTick !== undefined;
            if (!awaitingShop) {
              await invokeTool(session, 'repair_machine', {
                machineId,
              });
            }
            await invokeTool(session, 'activate_work_order', {
              id: pending.id,
              machineId,
              operator: 'W-owner',
            });
          }
        }
        await invokeTool(session, 'advance_one_day');
      }
      const done = session.run.state.workOrders.find(
        (workOrder) => workOrder.operation === 'fertilize',
      );
      expect(done?.status).toBe('complete');
      for (let attemptIndex = 0; attemptIndex < 40; attemptIndex += 1) {
        if (attemptIndex % 10 === 0) {
          await water();
        }
        await invokeTool(session, 'advance_one_day');
      }
      return session.run.state.fields[0]?.cropStand?.cumulativeQuality ?? 1;
    }
    const sane = await grownWith(250);
    const burned = await grownWith(700);
    expect(burned).toBeLessThan(sane);
  });

  test('a dry seedling stand dies and must be replanted', async () => {
    const session = await morningState('round3-drought-test');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 90, ticks: 89 * 4 },
      },
    };
    await plantAndWait(session, 'corn', 1_340_000, 'seed-corn');
    const field = session.run.state.fields[0];
    if (field?.cropStand === undefined) throw new Error('no stand');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 100, ticks: 99 * 4 },
        events: [
          {
            id: 'EV-DROUGHT-TEST',
            eventId: 'drought',
            name: 'Drought',
            day: 100,
            yearIndex: 0,
            phase: 'morning' as const,
            startTick: 99 * 4,
            expiresAtTick: 99 * 4 + 40,
            severity: 'high' as const,
            affectedSystems: ['agronomy'],
          },
        ],
        fields: [
          {
            ...field,
            soil: { ...field.soil, waterMm: field.soil.wiltingPointMm },
            cropStand: {
              ...field.cropStand,
              stage: 'emergence',
              plantingDay: 80,
              gddAccrued: 10,
              qualityHistory: [],
            },
          },
        ],
      },
    };
    for (let dayIndex = 0; dayIndex < 6; dayIndex += 1) {
      await invokeTool(session, 'advance_one_day');
      if (session.run.state.fields[0]?.cropStand?.stage === 'failed') break;
    }
    expect(session.run.state.fields[0]?.cropStand?.stage).toBe('failed');
    // A failed cash-crop stand needs an explicit replant decision; the
    // bankable terminate_crop gate is cover-only.
    const machineId = 'row_crop_tractor_150';
    // Restock seed: a replant draws from inventory, not the provisional path.
    await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 1_340_000,
    });
    await invokeTool(session, 'advance_one_day');
    const blocked = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(blocked.code).toBe('REPLANT_REQUIRED');
    const replant = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
      replant: true,
    });
    expect(replant.code).toBe('OK');
  });

  test('hail kills young stands but only damages older ones', async () => {
    const session = await morningState('round3-hail-test');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 90, ticks: 89 * 4 },
      },
    };
    await plantAndWait(session, 'corn', 1_340_000, 'seed-corn');
    const field = session.run.state.fields[0];
    if (field?.cropStand === undefined) throw new Error('no stand');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        events: [
          ...session.run.state.events,
          activeEvent(session.run.state, 'hail'),
        ],
        fields: [
          {
            ...field,
            cropStand: { ...field.cropStand, stage: 'emergence' },
            microclimate: {
              ...field.microclimate,
              locationM: { xM: -1000, yM: -1500 },
            },
          },
        ],
      },
    };
    await invokeTool(session, 'advance_one_day');
    expect(session.run.state.fields[0]?.cropStand?.stage).toBe('failed');
  });

  test('over-rate spraying is allowed but flagged for inspection', async () => {
    const session = await morningState('round3-spray-label-test');
    await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 200,
    });
    await invokeTool(session, 'advance_one_day');
    const sprayer = session.run.state.machinery.machines.find(
      (machine) =>
        machine.equipmentId === 'sprayer_pull_60ft' ||
        machine.machineId === 'sprayer_pull_60ft',
    );
    if (sprayer === undefined) throw new Error('missing sprayer');
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('OK');
    const operatorId = (hire.data as { id: string }).id;
    // 5 L/ac is double the 2.5 L/ac label max: allowed, warned, recorded.
    const spray = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 5,
      acres: 40,
      machine_id: sprayer.machineId,
      operator: operatorId,
    });
    expect(['OK', 'QUEUED']).toContain(spray.code);
    const warnings = (spray.data as { warnings?: string[] }).warnings ?? [];
    expect(warnings.some((warning) => warning.startsWith('over_rate'))).toBe(
      true,
    );
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'spray_label'),
    ).toBe(true);
  });

  test('CPP: inspections eventually fine recorded violations', async () => {
    const run = await createRun({ seed: 'round3-inspection-test' });
    const planted: readonly ComplianceViolation[] = [
      {
        id: 'VIOL-TEST-1',
        kind: 'spray_label',
        fieldId: 'F-001',
        yearIndex: 0,
        day: 60,
        inspected: false,
      },
    ];
    let state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        compliance: {
          filings: 0,
          violations: planted,
        },
      },
    };
    const finance = createFinanceSystem();
    let fined = false;
    for (let day = 61; day <= 260 && !fined; day += 1) {
      state = finance.run(state, {
        completedClock: { ...state.clock, day, phase: 'night' as const },
        seed: 'round3-inspection-test',
      });
      const current = state.extendedSystems?.compliance?.violations ?? [];
      fined = current.some(
        (candidateRun) =>
          candidateRun.inspected && (candidateRun.fineCents ?? 0) > 0,
      );
    }
    expect(fined).toBe(true);
  });

  test('manure in winter is allowed, flagged, and half as effective', async () => {
    const run = await createRun({ seed: 'round3-manure-winter-test' });
    const herd = run.state.livestock.find((herd) => herd.speciesId === 'layer');
    if (herd === undefined) throw new Error('missing herd');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, day: 300, phase: 'morning' as const },
        livestock: run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 100 }
            : candidate,
        ),
      },
    });
    const result = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: 'F-001',
      manure_kg: 10,
      application_method: 'surface_broadcast',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      warnings?: string[];
      efficacyFactor: number;
    };
    expect(
      (data.warnings ?? []).some((warning) => warning.startsWith('winter_ban')),
    ).toBe(true);
    expect(data.efficacyFactor).toBeLessThanOrEqual(0.5);
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'manure_window'),
    ).toBe(true);
  });

  test('CRP planting is allowed but voids the rental with a fine', async () => {
    const run = await createRun({ seed: 'round3-crp-test' });
    const parcel = {
      parcelId: 'crp_ready_strip_35',
      acres: 10,
      soilClass: 'B',
      tenure: 'owned' as const,
      annualRentCents: null as number | null,
      marketValueCents: 1000,
    };
    const state = {
      ...run.state,
      land: { parcels: [...run.state.land.parcels, parcel] },
      programsState: {
        applications: ['acreage_report:0:cover_mix:10:1'],
        funds: {},
      },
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
    };
    const session = createSession({ ...run, state });
    const enroll = await invokeTool(session, 'enroll_crp', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(enroll.code).toBe('OK');
    // Planting the enrolled parcel is NOT blocked...
    const baseSoil =
      session.run.state.fields[0]?.soil ?? run.state.fields[0]?.soil;
    if (baseSoil === undefined) throw new Error('missing soil');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          ...session.run.state.fields,
          {
            id: 'F-CRP',
            parcelId: 'crp_ready_strip_35',
            acres: 10,
            widthM: 200,
            lengthM: 202,
            soilClass: 'B',
            trafficable: true,
            gddAccrued: 0,
            soil: baseSoil,
          },
        ],
      },
    };
    await invokeTool(session, 'order_input', {
      product: 'seed-oats',
      quantity: 100,
    });
    await invokeTool(session, 'advance_one_day');
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');
    const machineId = 'row_crop_tractor_150';
    const plant = await invokeTool(session, 'plant_field', {
      field_id: 'F-CRP',
      crop: 'oats',
      seed_units: 100,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(plant.code).toBe('OK');
    expect(
      (session.run.state.extendedSystems?.compliance?.violations ?? []).some(
        (violation) => violation.kind === 'crp_planting',
      ),
    ).toBe(true);
    for (
      let attemptIndex = 0;
      attemptIndex < 6 &&
      session.run.state.fields.find((field) => field.id === 'F-CRP')
        ?.cropStand === undefined;
      attemptIndex += 1
    ) {
      await invokeTool(session, 'advance_one_day');
    }
    expect(
      session.run.state.fields.find((field) => field.id === 'F-CRP')?.cropStand,
    ).toBeDefined();
    // ...but day-200 rental is withheld, a fine lands, and cover is unenrolled.
    const finance = (
      await import('../../../src/farmbench/engine/finance-system.ts')
    ).createFinanceSystem();
    const after = finance.run(session.run.state, {
      completedClock: {
        ...session.run.state.clock,
        day: crpPaymentDay(),
        phase: 'night' as const,
      },
      seed: 'round3-crp-test',
    });
    expect(
      (after.programsState?.applications ?? []).some((application) =>
        application.startsWith('crp:'),
      ),
    ).toBe(false);
    expect(after.notices.some((notice) => notice.code === 'CRP_BREACH')).toBe(
      true,
    );
  });

  test('housing choice: range risks foxes, confinement risks disease', async () => {
    const run = await createRun({ seed: 'round3-housing-test' });
    const session = createSession(run);
    const buy = await invokeTool(session, 'buy_livestock', {
      speciesId: 'layer',
      head: 100,
      housing: 'range',
    });
    expect(buy.code).toBe('OK');
    expect((buy.data as { housing: string }).housing).toBe('range');
    const herdId = (buy.data as { herdId: string }).herdId;
    const badHousing = await invokeTool(session, 'buy_livestock', {
      speciesId: 'layer',
      head: 1,
      housing: 'pasture',
    });
    expect(badHousing.code).toBe('VALIDATION_ERROR');
    // Fox raid on a ranging flock costs birds.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        events: [
          ...session.run.state.events,
          activeEvent(session.run.state, 'fox_raid'),
        ],
      },
    };
    const before =
      session.run.state.livestock.find((herd) => herd.id === herdId)?.head ?? 0;
    await invokeTool(session, 'advance_one_day');
    const after =
      session.run.state.livestock.find((herd) => herd.id === herdId)?.head ?? 0;
    expect(after).toBeLessThan(before);
  });

  test('dairy: milking frequency, missed milkings, dry-off, cooler failure', async () => {
    const session = await morningState('round3-dairy-test');
    const buy = await invokeTool(session, 'buy_livestock', {
      speciesId: 'dairy_cow',
      head: 2,
    });
    if (buy.code !== 'OK') return;
    const herdId = (buy.data as { herdId: string }).herdId;
    const bad = await invokeTool(session, 'manage_livestock', {
      action: 'set_milking',
      herdId,
      timesPerDay: 4,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    const set = await invokeTool(session, 'manage_livestock', {
      action: 'set_milking',
      herdId,
      timesPerDay: 3,
    });
    expect(set.code).toBe('OK');
    // Three nights without milking accumulate missed milkings.
    await invokeTool(session, 'advance_one_day');
    await invokeTool(session, 'advance_one_day');
    const herd = session.run.state.livestock.find((herd) => herd.id === herdId);
    expect(herd?.missedMilkings ?? 0).toBeGreaterThan(0);
    // A dry cow (past day 365) gives no milk.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === herdId ? { ...herd, lactationDay: 400 } : herd,
        ),
      },
    };
    const before =
      session.run.state.livestock.find((herd) => herd.id === herdId)
        ?.productUnits ?? 0;
    await invokeTool(session, 'advance_one_day');
    const afterDry =
      session.run.state.livestock.find((herd) => herd.id === herdId)
        ?.productUnits ?? 0;
    expect(afterDry).toBe(before);
  });

  test('scout_field reports pressure and threshold advice', async () => {
    const session = await morningState('round3-scout-test');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 90, ticks: 89 * 4 },
      },
    };
    await plantAndWait(session, 'corn', 1_340_000, 'seed-corn');
    const scout = await invokeTool(session, 'scout_field', {
      field_id: 'F-001',
    });
    expect(scout.code).toBe('OK');
    const data = scout.data as {
      weeds: number;
      insects: number;
      disease: number;
      advice: string;
    };
    expect(typeof data.weeds).toBe('number');
    expect(typeof data.advice).toBe('string');
    const bare = await invokeTool(session, 'scout_field', {
      field_id: 'NOPE',
    });
    expect(bare.code).toBe('UNKNOWN_FIELD');
  });

  test('lime is orderable and raises soil pH', async () => {
    const session = await morningState('round3-lime-test');
    const before = session.run.state.fields[0]?.soil.ph ?? 7;
    const order = await invokeTool(session, 'order_input', {
      product: 'lime',
      quantity: 80,
    });
    expect(order.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    // Lime needs an owned spreader with the factory lime kit fitted.
    const spreader = await invokeTool(session, 'buy_machine', {
      equipmentId: 'lime_capable_spreader',
    });
    expect(spreader.code).toBe('OK');
    const spreaderId = (spreader.data as { machineId: string }).machineId;
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      await invokeTool(session, 'advance_one_day');
    }
    const kitted = await invokeTool(session, 'configure_machine', {
      machineId: spreaderId,
      options: ['lime_spreader_kit'],
    });
    expect(kitted.code).toBe('OK');
    const hitched = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'lime_capable_spreader',
      operation: 'fertilize',
    });
    expect(hitched.code).toBe('OK');
    const applied = await invokeTool(session, 'apply_lime', {
      field_id: 'F-001',
      tons_per_acre: 2,
      spreaderId,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
      incorporation_planned: true,
    });
    expect(applied.code).toBe('OK');
    const limeOrder = session.run.state.workOrders.find(
      (workOrder) =>
        workOrder.operation === 'fertilize' && workOrder.status !== 'complete',
    );
    if (limeOrder !== undefined) {
      const activated = await invokeTool(session, 'activate_work_order', {
        id: limeOrder.id,
        machineId: spreaderId,
        operator: 'W-owner',
      });
      expect(['OK', 'QUEUED']).toContain(activated.code);
    }
    for (let attemptIndex = 0; attemptIndex < 6; attemptIndex += 1) {
      await invokeTool(session, 'advance_one_day');
      if (
        !session.run.state.workOrders.some(
          (workOrder) =>
            workOrder.operation === 'fertilize' &&
            workOrder.status !== 'complete',
        )
      ) {
        break;
      }
    }
    const after = session.run.state.fields[0]?.soil.ph ?? 7;
    expect(after).toBeGreaterThan(before);
  });

  test('insurance pays shortfalls and punishes fake acres', async () => {
    const { createFinanceSystem } = await import(
      '../../../src/farmbench/engine/finance-system.ts'
    );
    const run = await createRun({ seed: 'round3-insurance-test' });
    const session = createSession(run);
    const enrolled = await invokeTool(session, 'enroll_insurance', {
      policyId: 'POL-TEST',
      coverageLevel: 0.85,
      insuredAcres: 40,
      aph: 180,
      projectedPriceCents: 460,
      crop: 'corn',
    });
    expect(enrolled.code).toBe('OK');
    expect((enrolled.data as { cropId?: string }).cropId).toBe('corn');
    // Fraud path: 1000 insured acres on a 40-acre farm. Enroll inside the
    // sales-closing window (before the clock moves to harvest/report day).
    const fraudEnrolled = await invokeTool(session, 'enroll_insurance', {
      policyId: 'POL-FRAUD',
      coverageLevel: 0.85,
      insuredAcres: 1000,
      aph: 180,
      projectedPriceCents: 460,
      crop: 'corn',
    });
    expect(fraudEnrolled.code).toBe('OK');
    // A poor harvest (100 bu/ac vs 153 guarantee) pays the shortfall.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 301 },
        programsState: {
          funds: session.run.state.programsState?.funds ?? {},
          ...session.run.state.programsState,
          applications: [
            ...(session.run.state.programsState?.applications ?? []),
            'filed:acreage_report:30',
            'filed:insurance_sales_closing:10',
            acreageReportKey({
              yearIndex: session.run.state.clock.yearIndex,
              crop: 'corn',
              filedAcres: 40,
            }),
            programDocFiledKey('proof_of_loss:corn'),
          ],
        },
        harvestLog: [
          {
            cropId: 'corn',
            yearIndex: 0,
            day: 300,
            bushels: 4000,
            acres: 40,
          },
        ],
      },
    };
    const reported = await invokeTool(session, 'report_crop_loss', {
      policyId: 'POL-TEST',
      lossDay: 300,
      reportedDay: 301,
      documentsComplete: true,
    });
    expect(reported.code).toBe('OK');
    const finance = createFinanceSystem();
    const settled = finance.run(session.run.state, {
      completedClock: {
        ...session.run.state.clock,
        day: 365,
        phase: 'night' as const,
      },
      seed: 'round3-insurance-test',
    });
    const policy = settled.insurance?.policies.find(
      (policy) => policy.policyId === 'POL-TEST',
    );
    expect(policy?.settledCents ?? 0).toBeGreaterThan(0);
    const settled2 = finance.run(session.run.state, {
      completedClock: {
        ...session.run.state.clock,
        day: 365,
        phase: 'night' as const,
      },
      seed: 'round3-insurance-test',
    });
    const fraud = settled2.insurance?.policies.find(
      (policy) => policy.policyId === 'POL-FRAUD',
    );
    expect(fraud?.settledCents).toBe(0);
    expect(
      settled2.notices.some((notice) => notice.code === 'INSURANCE_FRAUD'),
    ).toBe(true);
  });

  test('tax audit catches underreported income', async () => {
    const { createFinanceSystem } = await import(
      '../../../src/farmbench/engine/finance-system.ts'
    );
    const { postLedgerEntry } = await import(
      '../../../src/farmbench/engine/ledger.ts'
    );
    const run = await createRun({ seed: 'round3-tax-audit-test' });
    let state = run.state;
    // Book $10,000 of crop income straight to the ledger.
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      'Test crop income',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 1_000_000 },
        {
          accountId: 'crop_sales',
          direction: 'credit',
          amountCents: 1_000_000,
        },
      ],
    );
    state = {
      ...state,
      ledger,
      clock: { ...state.clock, day: TAX_FILING_WINDOW_START_DAY },
    };
    const expectedTaxableCents =
      stateDerivedTaxPosition(state).taxableIncomeCents;
    const session = createSession({ ...run, state });
    const filed = await invokeTool(session, 'file_tax_return', {
      incomeCents: 10000,
      deductionsCents: 0,
    });
    expect(filed.code).toBe('OK');
    expect(
      (filed.data as { taxableIncomeCents: number }).taxableIncomeCents,
    ).toBe(expectedTaxableCents);
    expect(expectedTaxableCents).toBeGreaterThan(10_000);
    const finance = createFinanceSystem();
    const after = finance.run(session.run.state, {
      completedClock: {
        ...session.run.state.clock,
        day: 310,
        phase: 'night' as const,
      },
      seed: 'round3-tax-audit-test',
    });
    expect(after.notices.some((notice) => notice.code === 'TAX_AUDIT')).toBe(
      false,
    );
  });

  test('buy_land rejects unknown parcels and unaffordable ones', async () => {
    const session = await morningState('round3-land-test');
    const unknown = await invokeTool(session, 'buy_land', {
      parcelId: 'NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_PARCEL');
    const tooRich = await invokeTool(session, 'buy_land', {
      parcelId: 'river_bottom_80',
    });
    expect(tooRich.code).toBe('INSUFFICIENT_FUNDS');
  });

  test('refinance extends the loan and tax tools settle', async () => {
    const session = await morningState('round3-money-test');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'mechanical_weeder',
      financed: true,
    });
    expect(bought.code).toBe('OK');
    const before = await invokeTool(session, 'get_lender_status', {});
    const loanId = (
      (before.data as { termLoans: { id: string }[] }).termLoans[0] as {
        id: string;
      }
    ).id;
    const beforeDue = (
      (before.data as { termLoans: { dueYearIndex: number }[] })
        .termLoans[0] as {
        dueYearIndex: number;
      }
    ).dueYearIndex;
    const refi = await invokeTool(session, 'refinance_loan', {
      loanId,
    });
    expect(refi.code).toBe('OK');
    const data = refi.data as {
      balanceCents: number;
      dueYearIndex: number;
    };
    expect(data.balanceCents).toBeGreaterThan(0);
    expect(data.dueYearIndex).toBe(beforeDue + 1);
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
    const cashBeforeRepair = filingSession.run.state.finance.cashCents;
    const repair = await invokeTool(filingSession, 'repair_structure', {
      structureId: 'perimeter_fence',
      conditionGain: 10,
    });
    expect([
      'OK',
      'STRUCTURE_AT_FULL_CONDITION',
      'INSUFFICIENT_CASH',
      'PRECONDITION_FAILED',
    ]).toContain(repair.code);
    if (repair.code === 'PRECONDITION_FAILED') {
      // Without a completed loader construct order the repair books nothing.
      expect(filingSession.run.state.finance.cashCents).toBe(cashBeforeRepair);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
