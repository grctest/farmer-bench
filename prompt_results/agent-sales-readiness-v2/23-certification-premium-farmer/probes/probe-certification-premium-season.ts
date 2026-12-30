/**
 * Fixed-seed (seed 1) dispatcher probe for the certification-premium farmer lens.
 *
 * Each arm creates a real seed-1 run and exercises the public tool surface:
 *   get_observation -> apply_certification -> manage_livestock (tag_id)
 *   -> log_certification_record -> plant_field -> harvest_field
 *   -> get_spot_quote / sell_spot / sell_direct -> get_certifications
 *
 * Fast-forward preconditions (documented, not part of the lens):
 *   - the planted zone stands are patched to `mature` at a fixed biological yield
 *     so the probe does not need 1,460 ticks of growth;
 *   - the clock is placed at day 90 (enrolment), day 110 (plant) and day 265 (harvest);
 *   - the cached work window is reset to an open window at harvest;
 *   - the harvested lots are dried to 12% moisture with grade `No.2` so the
 *     unrelated elevator moisture gate cannot mask the certification settlement.
 * Everything from `apply_certification` / `log_certification_record` through the
 * sale handlers is real dispatcher work on unchanged engine code.
 *
 * Run one arm or all arms:
 *   bun prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer/probes/probe-certification-premium-season.ts [ARM]
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

type Session = ReturnType<typeof createSession>;
const tick = (session: Session) => {
  session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, {
    validate: false,
  });
};

type Arm = {
  label: string;
  enroll?: 'organic_transitional' | 'local_csa' | 'organic';
  confirm?: boolean;
  enrollDay?: number;
  records?: 'none' | 'field' | 'herd';
  sellDirect?: boolean;
  callerPrice?: boolean;
};

async function runArm(opts: Arm) {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  const st = () => session.run.state as any;
  const log: Record<string, any> = { label: opts.label };
  const enrollDay = opts.enrollDay ?? 90;

  session.run = {
    ...session.run,
    state: { ...session.run.state, clock: clockAtTick((enrollDay - 1) * 4) },
  };

  if (opts.enroll) {
    const args: any = { certification: opts.enroll, acres: 40 };
    if (opts.confirm === true) args.confirm = true;
    const app = await invokeTool(session, 'apply_certification', args);
    log.apply = { code: app.code, data: JSON.parse(JSON.stringify(app.data ?? {})) };
  }

  // Orientation read: does buildObservation carry certification state / premium channels?
  const obs = await invokeTool(session, 'get_observation', {});
  const cred: any = (obs.data as any)?.sales?.credentials;
  log.orientation = {
    salesKeys: Object.keys((obs.data as any)?.sales ?? {}),
    credentialsPresent: cred !== undefined,
    certificationsInObservation: Array.isArray(cred?.certifications)
      ? cred.certifications.length
      : null,
    availableProgramsInObservation: Array.isArray(cred?.availablePrograms)
      ? cred.availablePrograms.length
      : null,
    channelCatalogueSample: (obs.data as any)?.catalogues?.channels?.slice(0, 2),
    channelCataloguePublishesRequiresCertification: JSON.stringify(
      (obs.data as any)?.catalogues?.channels ?? [],
    ).includes('requires'),
  };
  const channels = await invokeTool(session, 'get_market_channels', {});
  log.marketChannels = (channels.data as any)?.channels
    ?.filter((c: any) => c.requires_certification !== undefined)
    .map((c: any) => ({
      id: c.id,
      requires_certification: c.requires_certification,
      gateSatisfied: c.gateSatisfied,
    }));

  // Herd procedures on day 91 & 92 provide corroborated record evidence.
  if (opts.records === 'herd') {
    for (const day of [91, 92]) {
      session.run = {
        ...session.run,
        state: { ...session.run.state, clock: clockAtTick((day - 1) * 4) },
      };
      const proc = await invokeTool(session, 'manage_livestock', {
        action: 'tag_id',
        herdId: 'H-001',
      });
      log['procedure_day_' + day] = proc.code;
    }
    const appId = (st().extendedSystems?.certifications?.applications ?? [])[0]?.id;
    for (const day of [91, 92]) {
      const rec = await invokeTool(session, 'log_certification_record', {
        applicationId: appId,
        herdId: 'H-001',
        kind: 'husbandry',
        day,
        yearIndex: 0,
      });
      log['record_day_' + day] = { code: rec.code, data: rec.data };
    }
  }

  // Plant corn at day 110.
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((110 - 1) * 4),
      inventory: [
        ...st().inventory,
        {
          id: 'L-PROBE-SEED-CORN',
          productId: 'seed-corn',
          quantity: 1340000,
          unit: 'seeds',
          valueCents: 1340000 * 4,
        },
      ],
    },
  };
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
  });
  const planted = await invokeTool(session, 'plant_field', {
    field_id: 'F-001',
    crop: 'corn',
    seed_units: 1340000,
    frostOverride: true,
    machine_id: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const pid = (planted.data as any)?.id;
  for (let i = 0; i < 10; i += 1) {
    tick(session);
    if (st().workOrders.find((w: any) => w.id === pid)?.status === 'complete') break;
  }
  log.certAfterPlantTicks = (
    st().extendedSystems?.certifications?.applications ?? []
  ).map((a: any) => ({ id: a.id, status: a.status }));
  log.finesAfterPlantTicks = (st().extendedSystems?.compliance?.violations ?? []).map(
    (v: any) => ({ kind: v.kind, fineCents: v.fineCents }),
  );

  if (opts.records === 'field') {
    const appId = (st().extendedSystems?.certifications?.applications ?? [])[0]?.id;
    const po = st().workOrders.find((w: any) => w.id === pid);
    const rec = await invokeTool(session, 'log_certification_record', {
      applicationId: appId,
      fieldId: 'F-001',
      kind: 'field_work',
      day: st().clock.day,
      yearIndex: 0,
    });
    log.fieldRecordAttempt = {
      completedWorkOrderDueDay: po?.dueDay,
      code: rec.code,
      data: rec.data,
    };
  }

  // Fast-forward stands to mature and jump into the corn harvest window.
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      fields: st().fields.map((f: any) => ({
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
                  yieldPotentialPerAcre: 200,
                  biologicalYieldPerAcre: 190,
                },
              },
        ),
      })),
    },
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((265 - 1) * 4),
      extendedSystems: {
        ...st().extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: 265,
            smokeIndex: 0,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
        wellbeing: { ...(st().extendedSystems?.wellbeing ?? {}), fatigue: 0 },
      },
      machinery: {
        ...st().machinery,
        machines: st().machinery.machines.map((m: any) =>
          m.machineId === 'combine_class7'
            ? { ...m, condition: 95, engineHours: 0, lastServiceEngineHours: 0 }
            : m,
        ),
      },
    },
  };
  await invokeTool(session, 'configure_machine', {
    machineId: 'combine_class7',
    attachmentId: 'corn_header_8row',
  });
  const harvested = await invokeTool(session, 'harvest_field', {
    field_id: 'F-001',
    machine_id: 'combine_class7',
    operator: 'W-owner',
    frostOverride: true,
  });
  const hoId = (harvested.data as any)?.id;
  for (let i = 0; i < 10; i += 1) {
    tick(session);
    const w = st().workOrders.find((w: any) => w.id === hoId);
    if (w?.status === 'complete' || w?.status === 'failed') break;
  }
  log.certAfterHarvestTicks = (
    st().extendedSystems?.certifications?.applications ?? []
  ).map((a: any) => ({ id: a.id, status: a.status }));
  log.finesAfterHarvestTicks = (st().extendedSystems?.compliance?.violations ?? []).map(
    (v: any) => ({ kind: v.kind, fineCents: v.fineCents }),
  );

  let lots = st().inventory.filter(
    (l: any) => l.productId === 'corn' && l.quantity > 0 && l.harvestReport !== undefined,
  );
  const rawMoisture = lots.map((l: any) => l.moisturePct);
  // Precondition: dry the lot (moisture is the elevator gate, not the certification lens).
  session.run = {
    ...session.run,
    state: {
      ...st(),
      inventory: st().inventory.map((l: any) => {
        if (!lots.some((x: any) => x.id === l.id)) return l;
        const { wetHoldingHours: _a, wetHoldingLimitHours: _b, ...rest } = l;
        return { ...rest, moisturePct: 12, grade: 'No.2' };
      }),
    },
  };
  lots = st().inventory.filter(
    (l: any) => l.productId === 'corn' && l.quantity > 0 && l.harvestReport !== undefined,
  );
  const lot = lots[0];
  log.lot = {
    id: lot?.id,
    quantity: lot?.quantity,
    unit: lot?.unit,
    grade: lot?.grade,
    rawMoisturePct: rawMoisture[0],
  };
  if (!lot) {
    log.error = 'no lot';
    return log;
  }

  // sell tools require a daytime sales phase; place the clock at evening.
  {
    const curDay = st().clock.day;
    session.run = {
      ...session.run,
      state: { ...session.run.state, clock: clockAtTick((curDay - 1) * 4 + 2) },
    };
  }

  const cashBefore = st().finance.cashCents;
  let sale: any;
  if (opts.sellDirect === true) {
    sale = await invokeTool(session, 'sell_direct', {
      channel: 'food_hub',
      crop: 'corn',
      lotId: lot.id,
      quantity: Math.floor(lot.quantity / 2),
    });
  } else {
    sale = await invokeTool(session, 'sell_spot', {
      lotId: lot.id,
      crop: 'corn',
      quantity: Math.floor(lot.quantity / 2),
    });
  }
  log.sale = { code: sale.code, data: JSON.parse(JSON.stringify(sale.data ?? {})) };
  log.cashDelta = st().finance.cashCents - cashBefore;

  if (sale.code === 'OK') {
    const before2 = st().finance.cashCents;
    const sale2 =
      opts.sellDirect === true
        ? await invokeTool(session, 'sell_direct', {
            channel: 'food_hub',
            crop: 'corn',
            lotId: lot.id,
            quantity: Math.floor(lot.quantity / 2),
          })
        : await invokeTool(session, 'sell_spot', {
            lotId: lot.id,
            crop: 'corn',
            quantity: Math.floor(lot.quantity / 2),
          });
    log.secondSale = {
      code: sale2.code,
      premiumPct: (sale2.data as any)?.certificationPremiumPct ?? null,
      fraudCaught: (sale2.data as any)?.certificationFraudCaught ?? null,
      withheld: (sale2.data as any)?.premiumWithheldReason ?? null,
      cashDelta: st().finance.cashCents - before2,
    };
  }

  if (opts.callerPrice === true) {
    const cheat = await invokeTool(session, 'sell_spot', {
      lotId: lot.id,
      crop: 'corn',
      quantity: 1,
      priceCentsPerUnit: 999999,
    });
    log.callerPriceAttempt = {
      code: cheat.code,
      data: JSON.parse(JSON.stringify(cheat.data ?? {})),
    };
  }

  const certs = await invokeTool(session, 'get_certifications', {});
  log.certFinal = (certs.data as any)?.certifications;
  log.fines = (st().extendedSystems?.compliance?.violations ?? []).map((v: any) => ({
    kind: v.kind,
    fineCents: v.fineCents,
    inspected: v.inspected,
  }));
  const obsAfter = await invokeTool(session, 'get_observation', {});
  log.observationAlertsAfter = ((obsAfter.data as any)?.alerts ?? [])
    .filter((a: any) => /certif|audit|suspens/i.test(JSON.stringify(a)))
    .slice(0, 5);
  log.cashEnd = st().finance.cashCents;
  log.nav = computeNav(st()).total;
  return log;
}

const arms: Arm[] = [
  { label: 'BASE' },
  { label: 'CERT_PAID_HERD', enroll: 'organic_transitional', records: 'herd', callerPrice: true },
  { label: 'CERT_FIELD_RECORD', enroll: 'organic_transitional', records: 'field' },
  { label: 'CERT_NO_RECORDS', enroll: 'organic_transitional', records: 'none' },
  { label: 'CERT_SKIPPED_DRAW', enroll: 'organic_transitional', enrollDay: 91, records: 'none' },
  { label: 'LOCAL_CSA_PAID', enroll: 'local_csa', records: 'herd', sellDirect: true },
  { label: 'LOCAL_CSA_FAIL', enroll: 'local_csa', records: 'none', sellDirect: true },
  { label: 'ORGANIC_TRANSITION', enroll: 'organic', confirm: true, records: 'none' },
];

const only = process.argv[2];
const selected = only === undefined ? arms : arms.filter((arm) => arm.label === only);
for (const arm of selected) {
  try {
    console.log(`ARM_RESULT ${JSON.stringify(await runArm(arm))}`);
  } catch (error) {
    console.log(`ARM_ERROR ${JSON.stringify({ label: arm.label, error: String(error) })}`);
  }
}
