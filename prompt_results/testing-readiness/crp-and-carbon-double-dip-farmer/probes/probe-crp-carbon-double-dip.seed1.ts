/**
 * CRP-and-carbon double-dip probe (fixed seed 1).
 *
 * Confirms the post-fix behaviour on the live dispatcher/engine:
 *   1. a recorded `crp_planting` violation withholds the CRP rental, fines 25k
 *      and unenrolls the parcel even when no live crop stand remains;
 *   2. `file_log_entry` upgrades a machine-filed work-order log entry;
 *   3. `enroll_crp` after an ecosystem enrollment is `PROGRAM_CONFLICT`;
 *   4. observation publishes the permanence term and 2x clawback multiplier;
 *   5. an unsettled credit lot has no clawback; a settled lot claws back 2x.
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { crpPaymentDay } from '../../../../src/farmbench/engine/calibrated-finance.ts';
import {
  ecosystemPermanenceClawback,
  ecosystemShortTermProgram,
} from '../../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { crpPaidForYear } from '../../../../src/farmbench/engine/programs.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Json = Record<string, unknown>;

function summarize(result: { code: string; data?: unknown }): Json {
  return {
    code: result.code,
    data: (result.data as Json | undefined) ?? {},
  };
}

async function crpDoubleDipProbe(): Promise<Json> {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
  await invokeTool(session, 'file_acreage_report', {
    crop: 'corn',
    filedAcres: 35,
  });
  const enrolled = await invokeTool(session, 'enroll_crp', {
    parcelId: 'crp_ready_strip_35',
  });
  const field = session.run.state.fields.find(
    (candidate) => candidate.parcelId === 'crp_ready_strip_35',
  );
  if (field === undefined) throw new Error('buy_land created no field');
  await invokeTool(session, 'order_input', {
    product: 'seed-oats',
    quantity: 200,
  });
  await invokeTool(session, 'advance_one_day');
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'oats',
    seedUnits: 150,
    machine_id: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  const violationRecorded = (
    session.run.state.extendedSystems?.compliance?.violations ?? []
  ).some((violation) => violation.kind === 'crp_planting');
  // Simulate a harvested stand: no live crop stand, only the violation remains.
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((crpPaymentDay() - 1) * 4),
      fields: session.run.state.fields.map((candidate) => {
        if (candidate.id !== field.id) return candidate;
        const { cropStand: _cropStand, ...rest } = candidate;
        return rest;
      }),
    },
  };
  const before = session.run.state.finance.cashCents;
  const tick = await invokeTool(session, 'advance_one_day');
  const after = session.run.state;
  const applications = after.programsState?.applications ?? [];
  return {
    enrollCode: enrolled.code,
    plantCode: plant.code,
    plantData: plant.data,
    violationRecorded,
    dailyTickCode: tick.code,
    cashDeltaCents: after.finance.cashCents - before,
    crpStillEnrolled: applications.includes('crp:crp_ready_strip_35'),
    crpPaidForYear: crpPaidForYear(after.programsState?.funds, 0),
    breachNotice: after.notices.some((notice) => notice.code === 'CRP_BREACH'),
  };
}

async function ecosystemProbe(): Promise<Json> {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const field = session.run.state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const log = await invokeTool(session, 'file_log_entry', {
    action: 'plant',
    targetId: field.id,
  });
  const enrolled = await invokeTool(session, 'enroll_ecosystem_market', {
    programId: 'eco-carbon-cover',
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
  });
  const recordId = (enrolled.data as { record?: { id?: string } })?.record?.id;
  if (recordId === undefined) throw new Error('enrollment returned no record');
  const verify = await invokeTool(session, 'verify_ecosystem_credits', {
    recordId,
    fieldId: field.id,
    loggedActions: ['plant'],
    practice: 'cover_crop',
  });
  const record = session.run.state.ecosystemMarkets?.records?.find(
    (candidate) => candidate.id === recordId,
  );
  const program = (session.run.catalog.ecosystemMarkets?.programs ?? []).find(
    (candidate) => candidate.id === 'eco-carbon-cover',
  );
  if (record === undefined || program === undefined) {
    throw new Error('missing ecosystem record or programme');
  }
  const unsettledClawback = ecosystemPermanenceClawback({
    record,
    program: ecosystemShortTermProgram(program),
    yearsHeld: 0,
  }).clawbackCents;
  const settle = await invokeTool(session, 'settle_ecosystem_credits', {
    recordId,
  });
  const cancel = await invokeTool(session, 'cancel_ecosystem_enrollment', {
    recordId,
  });
  const observation = await invokeTool(session, 'get_observation', {});
  const programRows = (
    observation.data as {
      catalogues?: {
        ecosystemPrograms?: readonly {
          id: string;
          permanenceYears?: number;
          earlyExitClawbackMultiplier?: number;
        }[];
      };
    }
  )?.catalogues?.ecosystemPrograms;
  const carbon = programRows?.find((row) => row.id === 'eco-carbon-cover');
  return {
    fileLogCode: log.code,
    enrollCode: enrolled.code,
    verifyCode: verify.code,
    creditsIssued: record.creditsIssued,
    unsettledClawbackCents: unsettledClawback,
    settleCode: settle.code,
    cancelClawbackCents: (cancel.data as Json)?.['clawbackCents'],
    observationPermanenceYears: carbon?.permanenceYears,
    observationClawbackMultiplier: carbon?.earlyExitClawbackMultiplier,
  };
}

async function crpAfterEcosystemProbe(): Promise<Json> {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
  const field = session.run.state.fields.find(
    (candidate) => candidate.parcelId === 'crp_ready_strip_35',
  );
  if (field === undefined) throw new Error('buy_land created no field');
  await invokeTool(session, 'file_acreage_report', {
    crop: 'corn',
    filedAcres: 35,
  });
  await invokeTool(session, 'file_log_entry', {
    action: 'plant',
    targetId: field.id,
  });
  const enrolled = await invokeTool(session, 'enroll_ecosystem_market', {
    programId: 'eco-carbon-cover',
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 35,
  });
  const crp = await invokeTool(session, 'enroll_crp', {
    parcelId: 'crp_ready_strip_35',
  });
  return {
    ecosystemEnrollCode: enrolled.code,
    crpEnrollCode: crp.code,
    conflictsWith: (crp.data as Json | undefined)?.['conflictsWith'],
  };
}

async function main(): Promise<void> {
  const out = {
    seed: '1',
    crpDoubleDip: await crpDoubleDipProbe(),
    ecosystem: await ecosystemProbe(),
    crpAfterEcosystem: await crpAfterEcosystemProbe(),
  };
  console.log(JSON.stringify(out, null, 2));
}

await main();
