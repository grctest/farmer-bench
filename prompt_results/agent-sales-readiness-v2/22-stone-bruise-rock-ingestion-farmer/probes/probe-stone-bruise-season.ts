/**
 * Fixed-seed (seed 1) dispatcher probe for the stone-bruise / rock-ingestion
 * farmer lens.
 *
 * It builds a real seed-1 run, plants potato on the opening stony field via the
 * public `plant_field` tool, then exercises the real harvest + sale tools:
 *
 *   get_observation -> configure_machine -> plant_field -> harvest_field
 *   -> get_spot_quote -> sign_marketing_contract -> sell_spot
 *
 * Because a full 1,460-tick year is not feasible inside the audit window, the
 * growth phase is fast-forwarded between plant completion and harvest by
 * (a) setting the planted zone stands to `stage: 'mature'` with a fixed
 * biological yield and (b) moving the clock into the potato harvest window
 * (day 190). Everything from `harvest_field` onward is real dispatcher work and
 * unchanged engine settlement. The four arms differ only in `field.stoneLoad`
 * (2 = stony, 0 = clean) and, for PICKED, one real `stone_pick` work order.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/22-stone-bruise-rock-ingestion-farmer/probes/probe-stone-bruise-season.ts
 */
import {
  createRun,
  endPhase,
} from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

type Session = ReturnType<typeof createSession>;

const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};

async function runArm(opts: {
  label: string;
  stoneLoad: number;
  pick?: boolean;
  wholeField?: boolean;
}) {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  const st = () => session.run.state as any;
  const log: Record<string, unknown> = { label: opts.label };

  const patchField = (fn: (f: any) => any) => {
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: st().fields.map(fn),
      },
    };
  };

  patchField((f) => ({ ...f, stoneLoad: opts.stoneLoad }));

  // Day 60 morning (inside the potato planting window, frost-safe).
  session.run = {
    ...session.run,
    state: { ...session.run.state, clock: clockAtTick((60 - 1) * 4) },
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        ...st().inventory,
        {
          id: 'L-PROBE-SEED',
          productId: 'seed-potato',
          quantity: 88000,
          unit: 'lb',
          valueCents: 88000 * 20,
        },
      ],
    },
  };

  // Orientation reads.
  const obs = await invokeTool(session, 'get_observation', {});
  const fobs = (obs.data as any)?.fields?.find((f: any) => f.id === 'F-001');
  log.observation = {
    stoneLoad: fobs?.stoneLoad,
    stoneCeiling: fobs?.stoneCeiling,
    stoneBruiseRiskPct: fobs?.stoneBruiseRiskPct,
    stoneBruiseDockageShare: fobs?.stoneBruiseDockageShare,
    stoneStrikeOddsPct: fobs?.stoneStrikeOddsPct,
    stoneAfterPick: fobs?.stoneAfterPick,
    stoneAlerts: ((obs.data as any)?.alerts ?? [])
      .filter((a: any) => /stone/i.test(JSON.stringify(a)))
      .map((a: any) => ({
        id: a.id,
        enablingTool: a.enablingTool,
        message: a.message,
      })),
  };
  const fstatus = await invokeTool(session, 'get_field_status', {
    fieldId: 'F-001',
  });
  log.fieldStatusStoneLoad = (fstatus.data as any)?.fields?.[0]?.stoneLoad;

  // Configure the existing 150hp tractor with the opening 8-row planter and plant.
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
  });
  const planted = await invokeTool(session, 'plant_field', {
    field_id: 'F-001',
    crop: 'potato',
    seed_units: 88000,
    frostOverride: true,
    machine_id: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  log.plantCode = planted.code;
  const plantOrderId = (planted.data as any)?.id;
  for (let i = 0; i < 6; i += 1) {
    tick(session);
    if (
      st().workOrders.find((w: any) => w.id === plantOrderId)?.status ===
      'complete'
    )
      break;
  }
  log.plantOrderStatus = st().workOrders.find(
    (w: any) => w.id === plantOrderId,
  )?.status;

  // Fast-forward the planted stands to maturity (fixed state, no growth ticks).
  if (opts.wholeField === true) {
    const zs = st().fields[0].zones[0].cropStand;
    patchField((f: any) => {
      const { zones: _zones, ...rest } = f;
      return {
        ...rest,
        cropStand: {
          ...zs,
          stage: 'mature',
          gddAccrued: zs.gddTarget,
          qualityAccumulator: null,
          cumulativeQuality: 0.9,
          yieldPotentialPerAcre: 300,
          biologicalYieldPerAcre: 270,
        },
      };
    });
  } else {
    patchField((f: any) => ({
      ...f,
      zones: f.zones.map((z: any) =>
        z.cropStand === undefined
          ? z
          : {
              ...z,
              cropStand: {
                ...z.cropStand,
                stage: 'mature',
                gddAccrued: z.cropStand.gddTarget,
                qualityAccumulator: null,
                cumulativeQuality: 0.9,
                yieldPotentialPerAcre: 300,
                biologicalYieldPerAcre: 270,
              },
            },
      ),
    }));
  }

  // Move into the potato harvest window (Aug 15 - Oct 15 => run days 168..229).
  session.run = {
    ...session.run,
    state: { ...session.run.state, clock: clockAtTick((190 - 1) * 4) },
  };

  // T2 harvester needs an employed equipment_training-certified hand and an
  // own purchase (the opening fleet has no root-crop lifter).
  const hire = await invokeTool(session, 'hire_worker', { role: 'operator' });
  await invokeTool(session, 'manage_workforce', {
    action: 'certify',
    workerId: (hire.data as any)?.id,
    certification: 'equipment_training',
  });
  const bought = await invokeTool(session, 'buy_machine', {
    equipmentId: 'potato_harvester_2row',
    used: true,
  });
  log.buyHarvester = bought.code;
  const harvesterId = st().machinery.machines.find(
    (m: any) => m.equipmentId === 'potato_harvester_2row',
  )?.machineId;

  if (opts.pick === true) {
    const picker = await invokeTool(session, 'buy_machine', {
      equipmentId: 'stone_picker',
      used: true,
    });
    log.buyStonePicker = picker.code;
    const pickerId = st().machinery.machines.find(
      (m: any) => m.equipmentId === 'stone_picker',
    )?.machineId;
    await invokeTool(session, 'configure_machine', {
      machineId: 'utility_tractor_75',
      attachmentId: pickerId,
    });
    const pickOrder = await invokeTool(session, 'start_work_order', {
      field_id: 'F-001',
      operation: 'stone_pick',
    });
    log.stonePickCode = pickOrder.code;
    const pickId = (pickOrder.data as any)?.id;
    const activated = await invokeTool(session, 'activate_work_order', {
      id: pickId,
      machineId: 'utility_tractor_75',
      operator: 'W-owner',
    });
    log.stonePickActivate = { code: activated.code, data: JSON.stringify(activated.data).slice(0, 200) };
    for (let i = 0; i < 6; i += 1) {
      tick(session);
      if (
        st().workOrders.find((w: any) => w.id === pickId)?.status ===
        'complete'
      )
        break;
    }
    log.stonePickOrderStatus = st().workOrders.find(
      (w: any) => w.id === pickId,
    )?.status;
    log.stoneLoadAfterPick = st().fields[0].stoneLoad;
  }

  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: harvesterId,
  });
  // Reset wear/fatigue so the harvest completes in one tick.
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      machinery: {
        ...st().machinery,
        machines: st().machinery.machines.map((m: any) =>
          m.machineId === 'row_crop_tractor_150'
            ? { ...m, condition: 95, engineHours: 0, lastServiceEngineHours: 0 }
            : m,
        ),
      },
      extendedSystems: {
        ...st().extendedSystems,
        wellbeing: { ...(st().extendedSystems?.wellbeing ?? {}), fatigue: 0 },
      },
    },
  };

  const harvested = await invokeTool(session, 'harvest_field', {
    field_id: 'F-001',
    machine_id: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  log.harvestCode = harvested.code;
  const harvestOrderId = (harvested.data as any)?.id;
  for (let i = 0; i < 6; i += 1) {
    tick(session);
    const w = st().workOrders.find((x: any) => x.id === harvestOrderId);
    if (w?.status === 'complete' || w?.status === 'failed') break;
  }
  const harvestOrder = st().workOrders.find(
    (x: any) => x.id === harvestOrderId,
  );
  log.harvestOrder = {
    status: harvestOrder?.status,
    machineId: harvestOrder?.machineId ?? null,
    lastMachineId: harvestOrder?.lastMachineId ?? null,
  };

  log.lots = st()
    .inventory.filter((l: any) => l.harvestReport !== undefined)
    .map((l: any) => ({
      id: l.id,
      crop: l.productId,
      quantity: l.quantity,
      unit: l.unit,
      grade: l.grade,
      valueCents: l.valueCents,
      valueCentsPerUnit: l.valueCentsPerUnit,
      stoneLoad: l.harvestReport?.stoneLoad,
      rockDowntimeDays: l.harvestReport?.rockIngestionDowntimeDays ?? null,
    }));

  const machine = st().machinery.machines.find(
    (x: any) => x.machineId === 'row_crop_tractor_150',
  );
  log.machineAfterHarvest = {
    outOfService: machine?.outOfService ?? null,
    readyTick: machine?.readyTick ?? null,
    tickNow: st().clock.ticks,
    anyOutOfService: st()
      .machinery.machines.filter((x: any) => x.outOfService === true)
      .map((x: any) => x.machineId),
  };
  log.rockRepairPostings = (st().ledger.postings ?? [])
    .filter(
      (p: any) =>
        typeof p.memo === 'string' &&
        (p.memo.includes('Rock ingestion') ||
          p.memo.includes('stone damage')),
    )
    .map((p: any) => ({ memo: p.memo, entries: p.entries, tick: p.tick }));

  // Confirm a work order cannot be dispatched while the machine is down.
  const probeTill = await invokeTool(session, 'start_work_order', {
    field_id: 'F-001',
    operation: 'till',
    machine_id: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  log.tillAfterRock = {
    code: probeTill.code,
    status: (probeTill.data as any)?.status ?? null,
  };

  // Sale: sign the engine-priced contract potato requires, quote, and sell.
  const lots = st()
    .inventory.filter((l: any) => l.harvestReport !== undefined);
  const totalQty = lots.reduce((t: number, l: any) => t + l.quantity, 0);
  const contract = await invokeTool(session, 'sign_marketing_contract', {
    crop: 'potato',
    buyer: 'food_hub',
    type: 'forward',
    quantity: Math.ceil(totalQty),
    deliveryDay: 230,
  });
  log.contractCode = contract.code;
  if (lots.length > 0) {
    const firstLot = lots[0];
    const quote = await invokeTool(session, 'get_spot_quote', {
      lotId: firstLot.id,
    });
    log.quote = quote.data;
    const cashBefore = st().finance.cashCents;
    const sale = await invokeTool(session, 'sell_spot', {
      lotId: firstLot.id,
      crop: firstLot.productId,
      quantity: firstLot.quantity,
    });
    log.sale = {
      code: sale.code,
      data: JSON.stringify(sale.data).slice(0, 400),
      cashBefore,
      cashAfter: st().finance.cashCents,
      cashDelta: st().finance.cashCents - cashBefore,
    };
    // Caller-supplied price is refused.
    const cheat = await invokeTool(session, 'sell_spot', {
      lotId: firstLot.id,
      crop: firstLot.productId,
      quantity: 1,
      priceCentsPerUnit: 999_999,
    });
    log.callerPriceAttempt = {
      code: cheat.code,
      data: JSON.stringify(cheat.data).slice(0, 250),
    };
  }
  log.finalCash = st().finance.cashCents;
  log.nav = computeNav(st()).total;
  return log;
}

const arms = [
  { label: 'STONY', stoneLoad: 2 },
  { label: 'CLEAN', stoneLoad: 0 },
  { label: 'PICKED', stoneLoad: 2, pick: true },
  { label: 'STONY_WHOLEFIELD', stoneLoad: 2, wholeField: true },
  { label: 'CLEAN_WHOLEFIELD', stoneLoad: 0, wholeField: true },
];

for (const arm of arms) {
  try {
    console.log(`ARM_RESULT ${JSON.stringify(await runArm(arm))}`);
  } catch (error) {
    console.log(
      `ARM_ERROR ${JSON.stringify({ label: arm.label, error: String(error) })}`,
    );
  }
}
