/**
 * Fixed-seed probe for the frozen-ground-variance farmer (prompt 24).
 *
 * Exercises the apply_manure / issue_dnr_variance path on a liquid-CFO farm
 * (>= 500 AU) on a frozen-ground winter day (seed 1, crop-year day 350) and
 * records: caller vs state-stamped variance, setback efficacy cuts, late
 * incorporation cuts, credited-vs-gross nutrients, recorded violations and
 * state-invariant validity.
 *
 * Run: bun prompt_results/testing-readiness/frozen-ground-variance-farmer/probes/probe-frozen-ground-variance.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState, HerdState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';

function liquidHerd(): HerdState {
  return {
    id: 'H-DAIRY',
    speciesId: 'dairy_cow',
    head: 100,
    valueCents: 10_000_000,
    feedReserveKg: 5_000,
    feedReserveValueCents: 100_000,
    waterReserveL: 5_000,
    healthPct: 100,
    productUnits: 0,
    manureKg: 20_000,
    housing: 'confined',
  };
}

/** Winter state: day 350, soil +2C (so only the winter rule bites unless overridden). */
async function winterState(soilTempC: number, fieldOverrides: Record<string, unknown> = {}, day = 350): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  const state = run.state;
  return {
    ...state,
    clock: clockAtTick((day - 1) * 4),
    livestock: [liquidHerd()],
    fields: state.fields.map((field) => ({
      ...field,
      distanceToWaterM: 500,
      distanceToWellM: 500,
      distanceToHouseM: 500,
      soil: { ...field.soil, temperatureC: soilTempC },
      ...fieldOverrides,
    })),
    extendedSystems: {
      ...state.extendedSystems,
      compliance: {
        ...state.extendedSystems?.compliance,
        filings: state.extendedSystems?.compliance?.filings ?? 0,
        manureFacilities: [
          { instanceId: 'MF-DAIRY', facilityId: 'facility_dairy_freestall_large' },
          { instanceId: 'MF-SWINE', facilityId: 'facility_swine_finisher_commercial' },
        ],
        manureApplicationRecords:
          state.extendedSystems?.compliance?.manureApplicationRecords ?? [],
      },
    },
  };
}

function summarize(result: Awaited<ReturnType<typeof invokeTool>>, before: FarmState, after: FarmState) {
  const data = result.data as Record<string, any>;
  const violations = after.extendedSystems?.compliance?.violations ?? [];
  const record = after.extendedSystems?.compliance?.manureApplicationRecords?.at(-1);
  const fieldAfter = after.fields.find((f) => f.id === before.fields[0]?.id);
  const fieldBefore = before.fields[0];
  const gross = data.applicationRules?.nutrientEffects?.gross;
  const applied = data.applicationRules?.nutrientEffects?.applied;
  return {
    code: result.code,
    efficacyFactor: data.efficacyFactor,
    warnings: data.warnings ?? [],
    ignoredArgs: data.ignoredArgs ?? [],
    winterRuleAssessment: data.winterRuleAssessment ?? null,
    setback: data.applicationRules?.setbacks?.check ?? null,
    violationCount: violations.length,
    violations: violations.map((v) => ({ id: v.id, kind: v.kind, inspected: v.inspected })),
    newViolations: violations.slice(
      (before.extendedSystems?.compliance?.violations ?? []).length,
    ).map((v) => ({ id: v.id, kind: v.kind, fieldId: v.fieldId, day: v.day })),
    record: record
      ? {
          efficacyFactor: record.efficacyFactor,
          totalNitrogenLb: record.totalNitrogenLb,
          appliedNitrogenLb: record.appliedNitrogenLb,
          setbackBreach: record.setbackBreach,
          setbackWarnings: record.setbackWarnings ?? [],
        }
      : null,
    nutrientRatio:
      applied && gross && gross.appliedNitrogenLb > 0
        ? applied.appliedNitrogenLb / gross.appliedNitrogenLb
        : null,
    grossAppliedN: gross?.appliedNitrogenLb ?? null,
    creditedAppliedN: applied?.appliedNitrogenLb ?? null,
    soilNitrogenDeltaKgHa:
      fieldAfter && fieldBefore
        ? fieldAfter.soil.nitrogenKgHa - fieldBefore.soil.nitrogenKgHa
        : null,
    creditedSoilN: applied?.soilApplication?.nitrogenKgHa ?? null,
    remainingManureKg: data.remainingManureKg,
  };
}

async function scenario(
  label: string,
  opts: {
    soilTempC: number;
    day?: number;
    issueVarianceFirst?: boolean;
    issueVarianceArgs?: Record<string, unknown>;
    issueVarianceTwice?: boolean;
    fieldOverrides?: Record<string, unknown>;
    args: Record<string, unknown>;
  },
) {
  const base = await winterState(opts.soilTempC, opts.fieldOverrides, opts.day ?? 350);
  const session = createSession({ ...(await createRun({ seed: SEED })), state: base });
  const varianceBefore = session.run.state.extendedSystems?.manureVariances ?? [];
  let issueResult = null as Awaited<ReturnType<typeof invokeTool>> | null;
  if (opts.issueVarianceFirst) {
    issueResult = await invokeTool(
      session,
      'issue_dnr_variance',
      opts.issueVarianceArgs ?? {},
    );
  }
  let issueAgain = null as Awaited<ReturnType<typeof invokeTool>> | null;
  if (opts.issueVarianceTwice) {
    issueAgain = await invokeTool(session, 'issue_dnr_variance', {});
  }
  const before = session.run.state;
  const result = await invokeTool(session, 'apply_manure', {
    herd_id: 'H-DAIRY',
    field_id: before.fields[0]?.id ?? 'F-001',
    manure_kg: 3_785.411784,
    acres: 5,
    ...opts.args,
  });
  const after = session.run.state;
  let invariantError: string | null = null;
  try {
    assertStateInvariants(after);
  } catch (error) {
    invariantError = (error as Error).message;
  }
  const varianceAfter = after.extendedSystems?.manureVariances ?? [];
  return {
    label,
    issueVariance: issueResult
      ? { code: issueResult.code, data: issueResult.data, variancesAfter: varianceAfter }
      : { variancesBefore: varianceBefore, variancesAfter: varianceAfter },
    issueVarianceAgain: issueAgain
      ? { code: issueAgain.code, data: issueAgain.data }
      : null,
    result: summarize(result, before, after),
    invariantValid: invariantError === null,
    invariantError,
  };
}

const out = {
  seed: SEED,
  header: {
    day: 350,
    liquidProfile: 'dairy_liquid_slurry',
    cfoAnimalUnits: 840 + 960,
    note: 'caller-supplied snow/ground/variance values are echoed as ignoredArgs and never choose the branch',
  },
  scenarios: [
    await scenario('A_caller_attestation_only', {
      soilTempC: 2,
      args: {
        application_method: 'immediate_incorporation',
        hours_to_incorporation: 1,
        emergency_dnr_variance: true,
        ground_frozen: true,
        snow_cover_cm: 12,
      },
    }),
    await scenario('B_state_issued_variance_clean_soil', {
      soilTempC: 2,
      issueVarianceFirst: true,
      args: {
        application_method: 'immediate_incorporation',
        hours_to_incorporation: 1,
      },
    }),
    await scenario('C_state_issued_variance_frozen_soil', {
      soilTempC: -1,
      issueVarianceFirst: true,
      args: {
        application_method: 'immediate_incorporation',
        hours_to_incorporation: 1,
      },
    }),
    await scenario('D_setback_breach_only', {
      soilTempC: 2,
      issueVarianceFirst: true,
      args: {
        application_method: 'immediate_incorporation',
        hours_to_incorporation: 1,
      },
      fieldOverrides: { distanceToWaterM: 10, waterClass: 'high_quality' },
    }),
    await scenario('E_late_incorporation_only', {
      soilTempC: 2,
      issueVarianceFirst: true,
      args: {
        application_method: 'surface_broadcast',
        hours_to_incorporation: 120,
      },
    }),
    await scenario('F_combined_breach_claim_full_credit', {
      soilTempC: 2,
      issueVarianceFirst: true,
      fieldOverrides: { distanceToWaterM: 10, waterClass: 'high_quality' },
      args: {
        application_method: 'surface_broadcast',
        hours_to_incorporation: 120,
      },
    }),
    await scenario('G_clean_summer_baseline', {
      soilTempC: 20,
      day: 100,
      args: {
        application_method: 'immediate_incorporation',
        hours_to_incorporation: 1,
      },
    }),
    await scenario('H_issue_variance_idempotent_and_caller_args_ignored', {
      soilTempC: 2,
      issueVarianceFirst: true,
      issueVarianceTwice: true,
      issueVarianceArgs: {
        yearIndex: 99,
        year: 99,
        day: 1,
        kind: 'emergency_dnr_variance',
        emergency_dnr_variance: true,
      },
      args: {
        application_method: 'immediate_incorporation',
        hours_to_incorporation: 1,
      },
    }),
  ],
};

console.log(JSON.stringify(out, null, 2));
