/**
 * Fixed-seed dispatcher probe (seed 1) for stage 4 (sticky-card scouting,
 * beneficial releases, forecast alert and release caps).
 * A valid soybean stand is injected so the crop gate is exercised.
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-scouting-release.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../src/farmbench/engine/phenology.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const baseState: FarmState = run.state;
const fieldId = baseState.fields[0]?.id ?? '';

function soybeanStand() {
  return createCropStand({
    cropId: 'soybean',
    baseTempC: 10,
    gddTarget: 1200,
    plantingDay: 120,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 55,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1000,
      harvestCostCentsPerUnit: 90,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

// Seed a planted field and open a stem so the beneficial crop gate passes.
const seeded: FarmState = {
  ...baseState,
  fields: baseState.fields.map((field) =>
    field.id === fieldId ? { ...field, cropStand: soybeanStand() } : field,
  ),
};
const session = createSession({ ...run, state: seeded });

await invokeTool(session, 'build_protected_structure', {
  fieldId,
  structureKind: 'greenhouse',
});
await invokeTool(session, 'manage_greenhouse', { action: 'enable', fieldId });
await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'heat',
  setpointC: 20,
  targetHumidityPct: 70,
});

// Give the seam some accumulated heat so scouting pressure is non-zero, then
// scout through the public dispatcher.
const withHeat: FarmState = {
  ...session.run.state,
  fields: session.run.state.fields.map((field) =>
    field.id === fieldId
      ? {
          ...field,
          greenhouseClimate: {
            ...field.greenhouseClimate!,
            degreeHours: 30,
            lastScoutDay: session.run.state.clock.day - 5,
          },
        }
      : field,
  ),
};
session.run = { ...session.run, state: withHeat };
const cashBeforeScout = session.run.state.finance.cashCents;
const scout = await invokeTool(session, 'manage_greenhouse', {
  action: 'scout',
  fieldId,
});
const cashAfterScout = session.run.state.finance.cashCents;
const scoutAgain = await invokeTool(session, 'manage_greenhouse', {
  action: 'scout',
  fieldId,
});
out.scout = {
  code: scout.code,
  data: scout.data,
  cashDeltaCents: cashAfterScout - cashBeforeScout,
  immediateRepeatCode: scoutAgain.code,
  stickyCountStored:
    session.run.state.fields[0]?.greenhouseClimate?.stickyCount ?? null,
};

// Release a compatible beneficial through the public dispatcher.
const cashBeforeRelease = session.run.state.finance.cashCents;
const release = await invokeTool(session, 'manage_greenhouse', {
  action: 'beneficials',
  fieldId,
  beneficialId: 'lady_beetle',
});
out.release = {
  code: release.code,
  data: release.data,
  cashDeltaCents: session.run.state.finance.cashCents - cashBeforeRelease,
  climateBeneficialReleases:
    session.run.state.fields[0]?.greenhouseClimate?.beneficialReleases ?? null,
  fieldBeneficials: session.run.state.fields[0]?.beneficials?.length ?? null,
};

const duplicate = await invokeTool(session, 'manage_greenhouse', {
  action: 'beneficials',
  fieldId,
  beneficialId: 'lady_beetle',
});
out.duplicateRelease = { code: duplicate.code, data: duplicate.data };

const incompatible = await invokeTool(session, 'manage_greenhouse', {
  action: 'beneficials',
  fieldId,
  beneficialId: 'parasitic_wasp',
});
out.incompatibleRelease = {
  code: incompatible.code,
  data: incompatible.data,
};

// Alert on a high sticky-card count.
const withHighCount: FarmState = {
  ...session.run.state,
  fields: session.run.state.fields.map((field) =>
    field.id === fieldId
      ? {
          ...field,
          greenhouseClimate: {
            ...field.greenhouseClimate!,
            stickyCount: 20,
          },
        }
      : field,
  ),
};
session.run = { ...session.run, state: withHighCount };
const statusHigh = await invokeTool(session, 'manage_greenhouse', {
  action: 'status',
});
const observationHigh = await invokeTool(session, 'get_observation', {});
out.highCount = {
  statusAlerts: statusHigh.data?.alerts ?? null,
  statusNextTool: statusHigh.data?.fields?.[0]?.nextTool ?? null,
  observationAlerts: ((observationHigh.data as any)?.alerts ?? [])
    .filter((alert: any) => /pest|sticky/i.test(`${alert.id} ${alert.message}`))
    .map((alert: any) => ({
      id: alert.id,
      enablingTool: alert.enablingTool,
      message: alert.message,
    })),
};

// Cap: seed six active greenhouse releases and clear today's field duplicate
// so the next compatible release is refused by the active-record cap.
const capState: FarmState = {
  ...session.run.state,
  fields: session.run.state.fields.map((field) =>
    field.id === fieldId
      ? {
          ...field,
          beneficials: [],
          greenhouseClimate: {
            ...field.greenhouseClimate!,
            beneficialReleases: 6,
            beneficialReleaseRecords: Array.from({ length: 6 }, () => ({
              releasedOrdinal:
                session.run.state.clock.yearIndex * 365 +
                session.run.state.clock.day,
              expiresOrdinal:
                session.run.state.clock.yearIndex * 365 +
                session.run.state.clock.day +
                28,
            })),
          },
        }
      : field,
  ),
};
session.run = { ...session.run, state: capState };
const overCap = await invokeTool(session, 'manage_greenhouse', {
  action: 'beneficials',
  fieldId,
  beneficialId: 'predatory_mite',
});
out.overCap = { code: overCap.code, data: overCap.data };

console.log(JSON.stringify(out, null, 2));
