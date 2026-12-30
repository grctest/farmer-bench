/**
 * Fixed-seed probe for the worker-heat-safety farmer lens (prompt 58):
 * stage 3 strain hazard, PPE clamp and certified-operator mitigation.
 * Run: bun prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/probes/probe-strain-mitigation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  ERGONOMIC_HOURS_THRESHOLD,
  ergonomicInjuryRate,
  safetyIncidentRate,
} from '../../../../src/farmbench/engine/safety-system.ts';
import { certifiedRateMultiplier } from '../../../../src/farmbench/engine/safety.ts';

const seed = '1';
const run = await createRun({ seed });

// Pure hazard table: hours x fatigue x ppe x certified.
const hourTable = [4, 6, 6.5, 8, 10, 12, 18].map((hours) => ({
  hours,
  uncertifiedNoPpe: ergonomicInjuryRate(hours, 0, 1, false),
  uncertifiedPpe0_8: ergonomicInjuryRate(hours, 0, 0.8, false),
  certifiedNoPpe: ergonomicInjuryRate(hours, 0, 1, true),
  certifiedPpe0_8: ergonomicInjuryRate(hours, 0, 0.8, true),
}));

const fatigueTable = [0, 50, 100].map((fatigue) => ({
  fatigue,
  hours10UncertifiedPpe1: ergonomicInjuryRate(10, fatigue, 1, false),
  hours10CertifiedPpe1: ergonomicInjuryRate(10, fatigue, 1, true),
}));

// PPE clamp into [0.2, 1] and certified multiplier on the incident rate.
const ppeClampTable = [0.05, 0.2, 0.35, 0.8, 1, 1.5].map((ppeFactor) => ({
  ppeFactor,
  ergonomic: ergonomicInjuryRate(10, 0, ppeFactor, false),
  incident: safetyIncidentRate(false, 0.0002, 0, ppeFactor),
}));

// Certified ratio on each path.
const certifiedRatio = {
  incidentUncertified: safetyIncidentRate(false, 0.0002, 20, 0.8),
  incidentCertified: safetyIncidentRate(true, 0.0002, 20, 0.8),
  incidentRatio:
    safetyIncidentRate(true, 0.0002, 20, 0.8) /
    safetyIncidentRate(false, 0.0002, 20, 0.8),
  ergonomicUncertified: ergonomicInjuryRate(10, 20, 0.8, false),
  ergonomicCertified: ergonomicInjuryRate(10, 20, 0.8, true),
  ergonomicRatio:
    ergonomicInjuryRate(10, 20, 0.8, true) /
    ergonomicInjuryRate(10, 20, 0.8, false),
  certifiedRateMultiplier: certifiedRateMultiplier(true),
  uncertifiedRateMultiplier: certifiedRateMultiplier(false),
};

// Dispatcher readout: a 10 h-shift worker with and without PPE.
const session = createSession(run);
await invokeTool(session, 'hire_worker', { role: 'operator', workerId: 'W-1', skill: 0.9 });
await invokeTool(session, 'set_worker_schedule', { workerId: 'W-1', shiftHours: 10 });
const beforePpe = await invokeTool(session, 'get_safety_status', {});
await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 1 });
const afterPpe = await invokeTool(session, 'get_safety_status', {});
const exposure = await invokeTool(session, 'get_worker_exposure', { workerId: 'W-1' });

// Certify through the public exam surface, then read the exposure again.
let certifyCode = '';
let certifyData: unknown = null;
for (let attempt = 0; attempt < 3; attempt++) {
  const learned = (session.run.state.labour?.workers ?? []).find(
    (worker) => worker.id === 'W-1',
  );
  if (learned?.certifications?.includes('equipment_training')) break;
  const exam = await invokeTool(session, 'manage_workforce', {
    action: 'certify',
    workerId: 'W-1',
    certification: 'equipment_training',
  });
  certifyCode = exam.code;
  certifyData = exam.data;
}
const afterCert = await invokeTool(session, 'get_safety_status', {});

const out = {
  seed,
  thresholdHours: ERGONOMIC_HOURS_THRESHOLD,
  hourTable,
  fatigueTable,
  ppeClampTable,
  certifiedRatio,
  dispatcher: {
    beforePpe: {
      strainExposure: (beforePpe.data as any)?.strainExposure,
      ppe: (beforePpe.data as any)?.ppe,
    },
    afterPpe: {
      strainExposure: (afterPpe.data as any)?.strainExposure,
      ppe: (afterPpe.data as any)?.ppe,
    },
    exposure: {
      code: exposure.code,
      exposure: (exposure.data as any)?.exposure,
    },
    certify: { code: certifyCode, data: certifyData },
    afterCert: {
      strainExposure: (afterCert.data as any)?.strainExposure,
      workers: (afterCert.data as any)?.workers,
    },
  },
};

console.log(JSON.stringify(out, null, 2));
