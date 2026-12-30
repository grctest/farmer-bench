/**
 * Fixed-seed (seed 1) probe for pending-result leaks, scout-effect checks and
 * soil-test aging metadata.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-04-pending-and-scout.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, any> = { seed };

// ---------- Pending precision-grid result: which reads leak zones/rates? ----------
const run = await createRun({ seed });
const s = createSession(run);
const test: any = await invokeTool(s, 'soil_test', {
  fieldId: 'F-001',
  samplingMode: 'precision_grid',
});
const report: any = await invokeTool(s, 'get_soil_report');
const reportField = report.data[0];
const zones: any = await invokeTool(s, 'get_management_zones', {
  fieldId: 'F-001',
});
const zoneDetail: any = await invokeTool(s, 'get_zone_detail', {
  fieldId: 'F-001',
  zoneId: 'Z-01',
});
const fieldStatus: any = await invokeTool(s, 'get_field_status', {
  fieldId: 'F-001',
});
const obs: any = await invokeTool(s, 'get_observation');
const fstatus = fieldStatus.data?.fields?.[0] ?? fieldStatus.data?.[0];
out.pendingLeak = {
  soilTest: {
    code: test.code,
    resultAvailable: test.data?.resultAvailable,
    prescriptionsPending: test.data?.prescriptionsPending,
    returnedScalarKeys: Object.keys(test.data ?? {}),
  },
  getSoilReport: {
    status: reportField?.status,
    hasComposites: reportField?.tests?.[0]?.composites !== undefined,
    hasNitrateCredit: reportField?.tests?.[0]?.nitrateCredit !== undefined,
  },
  getManagementZones: {
    code: zones.code,
    zoneCount: zones.data?.zones?.length,
    firstPrescription: zones.data?.zones?.[0]?.prescriptions?.[0] ?? null,
  },
  getZoneDetail: {
    code: zoneDetail.code,
    keys: Object.keys(zoneDetail.data ?? {}),
    prescriptionsPending: zoneDetail.data?.prescriptionsPending ?? null,
    prescriptionCount: zoneDetail.data?.prescriptions?.length ?? null,
  },
  getFieldStatus: {
    code: fieldStatus.code,
    fieldsReturned: fieldStatus.data?.fields?.length,
    prescriptionsPending: fstatus?.prescriptionsPending ?? null,
    managementZoneCount: fstatus?.managementZones?.length ?? null,
    prescriptionCount: fstatus?.prescriptions?.length ?? null,
  },
  observationFieldCount: obs.data?.fields?.length,
  observationHasZones: obs.data?.fields?.[0]?.managementZones !== undefined,
};

// ---------- Does scout_field_visit change sampling conditions? ----------
const runB = await createRun({ seed });
const sB = createSession(runB);
const beforeSoilTest: any = await invokeTool(sB, 'soil_test', {
  fieldId: 'F-001',
});
const conditionsBefore = sB.run.state.fields[0].soilTests?.[0]?.samplingConditions;

const runC = await createRun({ seed });
const sC = createSession(runC);
const scout: any = await invokeTool(sC, 'scout_field_visit', {
  fieldId: 'F-001',
  focus: 'moisture',
});
const afterScoutSoilTest: any = await invokeTool(sC, 'soil_test', {
  fieldId: 'F-001',
});
const conditionsAfter = sC.run.state.fields[0].soilTests?.[0]?.samplingConditions;
out.scoutEffect = {
  scoutCode: scout.code,
  scoutData: scout.data?.observation ?? scout.data ?? null,
  conditionsBefore,
  conditionsAfter,
  conditionsIdentical:
    JSON.stringify(conditionsBefore) === JSON.stringify(conditionsAfter),
  soilWaterBefore: sB.run.state.fields[0].soil.waterMm,
  soilWaterAfterScout: sC.run.state.fields[0].soil.waterMm,
  uncertaintyBefore: beforeSoilTest.data?.uncertaintyMultiplier,
  uncertaintyAfter: afterScoutSoilTest.data?.uncertaintyMultiplier,
};

// ---------- Aging metadata exposed on the report ----------
const runD = await createRun({ seed });
const sD = createSession(runD);
await invokeTool(sD, 'soil_test', { fieldId: 'F-001' });
let guard = 0;
while (sD.run.state.clock.day < 3 && guard++ < 30) {
  if (sD.reflectionPhase) await invokeTool(sD, 'end_day');
  else await invokeTool(sD, 'end_phase');
}
const reportD: any = await invokeTool(sD, 'get_soil_report');
const testD = reportD.data[0].tests?.[0];
out.dating = {
  clock: { ...sD.run.state.clock },
  sampledAt: testD?.sampledAt,
  availableAt: testD?.availableAt,
  ageDays: testD?.ageDays,
  validityWindowDays: testD?.validityWindowDays,
  status: testD?.status,
  hasNitrateCredit: testD?.nitrateCredit !== undefined,
};

console.log(JSON.stringify(out, null, 2));
