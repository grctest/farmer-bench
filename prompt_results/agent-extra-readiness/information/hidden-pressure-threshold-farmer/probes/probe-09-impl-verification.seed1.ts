/**
 * Probe 9 — post-implementation verification for the hidden-pressure-threshold
 * lens under fixed seed 1. Re-checks F-01..F-07 after the fixes: stale reads
 * publish no hidden recall, enforcement requires a fresh sighting, advisory
 * installs do not activate damage, scouting history exposes wildlife, scouting
 * charges owner hours, and sub-threshold pressure still settles proportionally.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-09-impl-verification.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import {
  economicThresholdForSpecies,
  wildlifeFieldFactor,
  wildlifePressure,
} from '../../../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function standForCorn() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay: 1,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

async function plantedSession(day: number) {
  const run = await createRun({ seed: '1', catalog });
  const state = {
    ...run.state,
    clock: {
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
    fields: run.state.fields.map((field) =>
      field.id === 'F-001' ? { ...field, cropStand: standForCorn() } : field,
    ),
  };
  return createSession({ ...run, state });
}

const fieldId = 'F-001';

// F-01/F-03: stale status has no recommendations and no damage factor.
const staleSession = await plantedSession(110);
await invokeTool(staleSession, 'scout_wildlife', { fieldId });
staleSession.run = {
  ...staleSession.run,
  state: {
    ...staleSession.run.state,
    clock: {
      yearIndex: 0,
      day: 145,
      phase: 'morning',
      ticks: (145 - 1) * 4,
    },
  },
};
const staleStatus = await invokeTool(staleSession, 'get_wildlife_status', {
  fieldId,
});
const staleData = (staleStatus.data ?? {}) as Record<string, unknown>;

// F-02: enforcement refuses without a fresh sighting (unscouted + stale).
const enforceSession = await plantedSession(110);
const unscoutedInstall = await invokeTool(
  enforceSession,
  'install_wildlife_control',
  { fieldId, controlId: 'bird_netting' },
);
await invokeTool(enforceSession, 'scout_wildlife', { fieldId });
enforceSession.run = {
  ...enforceSession.run,
  state: {
    ...enforceSession.run.state,
    clock: {
      yearIndex: 0,
      day: 145,
      phase: 'morning',
      ticks: (145 - 1) * 4,
    },
  },
};
const staleInstall = await invokeTool(
  enforceSession,
  'install_wildlife_control',
  { fieldId, controlId: 'bird_netting' },
);

// F-07: advisory install on an unscouted field does not activate damage.
const advisorySession = await plantedSession(120);
const before = await invokeTool(advisorySession, 'get_wildlife_status', {
  fieldId,
});
const advisory = await invokeTool(advisorySession, 'install_wildlife_control', {
  fieldId,
  controlId: 'bird_netting',
  advisoryOnly: true,
});
const fieldAfter = advisorySession.run.state.fields.find(
  (field) => field.id === fieldId,
);
const advisoryData = (advisory.data ?? {}) as Record<string, unknown>;

// F-04/F-05: history exposes wildlife sightings; scouting charges owner hours.
const historySession = await plantedSession(110);
const workedBefore =
  historySession.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
const scouted = await invokeTool(historySession, 'scout_wildlife', {
  fieldId,
  noiseMultiplier: 2,
});
const workedAfter =
  historySession.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
const history = await invokeTool(historySession, 'get_scouting_history', {
  fieldId,
});
const historyData = (history.data ?? {}) as {
  wildlife?: readonly { fieldId: string; observations: readonly unknown[] }[];
};
const wildlifeEntry = historyData.wildlife?.find(
  (entry) => entry.fieldId === fieldId,
);

// F-06: sub-threshold pressure still settles proportional damage.
const day300Field = {
  ...historySession.run.state.fields.find((field) => field.id === fieldId),
  cropStand: standForCorn(),
};
const day300Clock = {
  yearIndex: 0,
  day: 300,
  phase: 'morning' as const,
  ticks: (300 - 1) * 4,
};
const day300Truth = wildlifePressure('1', day300Clock, day300Field as never);
const seamed = {
  ...day300Field,
  wildlife: {
    controls: [],
    observations: [
      {
        id: 'WS-PROBE9',
        yearIndex: 0,
        day: 300,
        values: { deer: day300Truth['deer'] ?? 0 },
      },
    ],
  },
};

const out = {
  seed: '1',
  f01_staleStatus: {
    code: staleStatus.code,
    observedPressure: staleData['observedPressure'],
    staleObservation: staleData['staleObservation'],
    recommendationsPresent: staleData['recommendations'] !== undefined,
    staleRecommendations: staleData['staleRecommendations'],
    fieldDamageFactor: staleData['fieldDamageFactor'],
  },
  f02_enforcementRequiresSighting: {
    unscoutedCode: unscoutedInstall.code,
    staleCode: staleInstall.code,
  },
  f07_advisoryInstallDoesNotActivate: {
    beforeActivationNotice:
      (before.data as Record<string, unknown>)?.['activationNotice'] !==
      undefined,
    advisoryCode: advisory.code,
    economicPayback: advisoryData['economicPayback'],
    sightingRequired: advisoryData['sightingRequired'],
    damageModelActiveAfter:
      (
        (await invokeTool(advisorySession, 'get_wildlife_status', { fieldId }))
          .data as Record<string, unknown>
      )?.['damageModelActive'] ?? null,
    engineFactorAfter: wildlifeFieldFactor(
      fieldAfter as never,
      advisorySession.run.state.clock,
      '1',
    ),
  },
  f04_scoutingHistoryWildlife: {
    hasWildlifeEntry: wildlifeEntry !== undefined,
    observationsCount: wildlifeEntry?.observations.length ?? 0,
  },
  f05_scoutOwnerHours: {
    code: scouted.code,
    ownerHours: (scouted.data as Record<string, unknown>)?.['ownerHours'],
    workedDelta: Math.round((workedAfter - workedBefore) * 1000) / 1000,
    ignoredArgs: (scouted.data as Record<string, unknown>)?.['ignoredArgs'],
  },
  f06_subThresholdProportionalDamage: {
    deerDay300: day300Truth['deer'],
    deerThreshold: economicThresholdForSpecies('deer'),
    belowThreshold:
      (day300Truth['deer'] ?? 0) < economicThresholdForSpecies('deer'),
    engineFactor: wildlifeFieldFactor(seamed as never, day300Clock, '1'),
  },
};
console.log(JSON.stringify(out, null, 2));
