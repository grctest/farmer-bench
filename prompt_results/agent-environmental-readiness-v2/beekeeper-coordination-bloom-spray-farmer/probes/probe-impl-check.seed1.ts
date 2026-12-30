/**
 * Fixed-seed implementation probe (seed 1) for the beekeeper-coordination
 * bloom-spray report. Confirms every finding's agent-facing behavior after
 * the implementation: observation label previews, notice lifecycle, spray
 * status readouts and the ghost tool.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer/probes/probe-impl-check.seed1.ts
 */

import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
const out: Record<string, unknown> = {};

// F-01: label gate inputs + per-field previews in the observation.
const obs = await invokeTool(session, 'get_observation', {});
const obsData = obs.data as Record<string, unknown>;
const v6 = obsData['v6'] as Record<string, unknown> | undefined;
out.labelGateInV6 = v6 !== undefined && 'labelGateInputs' in v6;
out.fieldLabelGates = v6?.['fieldLabelGates'] ?? null;

// F-12: ghost tool now registered.
out.getBeeSprayStatus = (
  await invokeTool(session, 'get_bee_spray_status', {
    fieldId: 'F-001',
  })
).code;

// F-08: assess_hive_siting accepts a site argument.
out.assessHiveSiting = (
  await invokeTool(session, 'assess_hive_siting', {
    siteKind: 'spray_adjacent',
  })
).code;

// F-07: notify before sprayer registration succeeds and creates the seam.
const est = await invokeTool(session, 'manage_bees', { action: 'establish' });
out.establish = est.code;
const notifyBefore = await invokeTool(session, 'manage_sprayer', {
  action: 'notify',
  fieldId: 'F-001',
});
out.notifyBeforeRegister = notifyBefore.code;
out.notifyId = (notifyBefore.data as Record<string, unknown>)['id'] ?? null;
const badApiary = await invokeTool(session, 'manage_sprayer', {
  action: 'notify',
  fieldId: 'F-001',
  apiaryId: 'B-missing',
});
out.notifyBadApiary = badApiary.code;
out.notifyBadApiaryRaw =
  (badApiary.data as Record<string, unknown>)['rawCode'] ?? null;

// F-04: get_apiary_quality publishes notice/live-exposure state.
const aq = await invokeTool(session, 'get_apiary_quality', {});
const colony = (aq.data as { colonies?: Record<string, unknown>[] } | undefined)
  ?.colonies?.[0];
out.apiaryQuality = colony
  ? {
      pollinatorNoticeActive: colony['pollinatorNoticeActive'],
      noticeDaysRemaining: colony['noticeDaysRemaining'],
      sprayInFlight: colony['sprayInFlight'],
      driftExposureFactor: colony['driftExposureFactor'],
      placementDriftExposureFactor: colony['placementDriftExposureFactor'],
    }
  : null;

// F-04: get_spray_stop_status publishes a pollinator block.
const ss = await invokeTool(session, 'get_spray_stop_status', {
  fieldId: 'F-001',
});
out.sprayStopPollinator =
  (ss.data as Record<string, unknown>)['pollinator'] ?? null;

console.log(JSON.stringify(out, null, 2));
