/**
 * Information-staleness farmer: fixed-seed --seed 1 end-to-end probe.
 * Public tool surface only; no model provider.
 *
 * Run from repo root:
 *   export PATH="/workspace/.tools:$PATH"
 *   export FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-05
 *   bun agent-extra-readiness/information/information-staleness-farmer/probes/probe-staleness-seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import {
  addInfoDays,
  compareInfoDates,
  infoDate,
  infoNotExpired,
  offsetInfoDays,
} from '../../../../src/farmbench/engine/info-state.ts';
import {
  imageryAlerts,
  IMAGERY_PRODUCTS,
} from '../../../../src/farmbench/engine/imagery.ts';
import { lettersAlerts } from '../../../../src/farmbench/engine/letters.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';

type S = Awaited<ReturnType<typeof createRun>>;
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const isReflecting = () =>
  (session as unknown as { reflectionPhase?: boolean }).reflectionPhase === true;

async function advanceOneDay() {
  const start = st().clock.day;
  let guard = 0;
  while (st().clock.day === start && guard < 12) {
    const res = await invokeTool(session, isReflecting() ? 'end_day' : 'end_phase', {});
    if (!res.ok) return { stopped: true, code: res.code, data: res.data };
    guard += 1;
  }
  return { stopped: st().clock.day === start, day: st().clock.day, calls: guard };
}

async function call(name: string, args: Record<string, unknown> = {}) {
  if (isReflecting()) await invokeTool(session, 'end_day', {});
  return invokeTool(session, name, args);
}

const out: Record<string, unknown> = { seed: '1' };

// Stage 1 — orientation
const obs0 = await call('get_observation');
const obsData = obs0.ok ? (obs0.data as Record<string, unknown>) : {};
const names = TOOL_REGISTRY.map((t) => t.name);
out.orientation = {
  observationOk: obs0.ok,
  hasAlertsArray: Array.isArray(obsData.alerts),
  initialAlertCount: Array.isArray(obsData.alerts) ? obsData.alerts.length : null,
  hasDeadlines: Array.isArray(obsData.deadlines),
  deadlineCount: Array.isArray(obsData.deadlines) ? obsData.deadlines.length : null,
  rumours: (obsData.rumours as { stale: boolean }[] | undefined)?.map((r) => r.stale) ?? [],
  imageryToolNames: names.filter((n) => /imagery/i.test(n)),
  infoToolNames: names.filter((n) => /advice|mail|consult|info_network|value_of_information/i.test(n)),
};

// Stage 2 — dating primitives
out.dating = {
  addInfoDaysAcrossYear: addInfoDays(infoDate(0, 360), 10),
  offsetInfoDaysNegativeClamp: offsetInfoDays(infoDate(0, 3), -5),
  offsetInfoDaysCrossesYear: offsetInfoDays(infoDate(1, 2), -5),
  compareInfoDatesLt: compareInfoDates(infoDate(0, 1), infoDate(0, 2)),
  compareInfoDatesEq: compareInfoDates(infoDate(1, 1), infoDate(1, 1)),
  infoNotExpiredAtExpiry: infoNotExpired({ expiresYearIndex: 0, expiresDay: 15 }, infoDate(0, 15)),
  infoNotExpiredAfterExpiry: infoNotExpired({ expiresYearIndex: 0, expiresDay: 15 }, infoDate(0, 16)),
};

// Stage 3/4/5 — imagery lifecycle through the dispatcher
const fieldId = st().fields[0].id;
const ordered = await call('order_imagery', { fieldId, productId: 'satellite_ndvi' });
const order = (st().extendedSystems?.imagery?.orders ?? [])[0];
out.imageryOrder = {
  ok: ordered.ok,
  code: ordered.code,
  data: ordered.data,
  recorded: order,
  revisitDays: IMAGERY_PRODUCTS.satellite_ndvi.revisitDays,
};

const timeline: Record<string, unknown>[] = [];
for (let day = 1; day <= 18; day += 1) {
  const alerts = imageryAlerts(st());
  const obs = await call('get_observation');
  const obsAlerts = obs.ok
    ? ((obs.data as Record<string, unknown>).alerts as { id: string; message: string; requires?: string; enablingTool?: string }[] | undefined) ?? []
    : [];
  const status = await call('get_imagery_status');
  const prescribe = await call('apply_imagery_prescription', { orderId: order?.id });
  timeline.push({
    day: st().clock.day,
    ticks: st().clock.ticks,
    reflectingAtRead: isReflecting(),
    alertsFromImageryAlerts: alerts.length,
    alertShape: alerts[0] ?? null,
    observationReachable: obs.ok,
    observationCode: obs.code,
    observationError: obs.ok ? null : obs.data,
    observationImageryAlertIds: obsAlerts.filter((a) => a.id.startsWith('imagery:')).map((a) => a.id),
    observationAlertCount: obsAlerts.length,
    statusStale: status.ok ? (status.data as { stale?: number }).stale : null,
    prescriptionCode: prescribe.code,
  });
  if (day < 18) await advanceOneDay();
}
out.imageryTimeline = timeline;

// Stage 6a — advice: no stored dated record; rumour stale flag
const advice = await call('get_advice', { source: 'crop_consultant' });
out.advice = {
  ok: advice.ok,
  code: advice.code,
  observedAt: advice.ok ? (advice.data as { observedAt?: unknown }).observedAt : null,
  dataKeys: advice.ok ? Object.keys(advice.data as object).sort() : [],
  infoNetworkKeys: Object.keys(st().extendedSystems?.infoNetwork ?? {}).sort(),
  rumourStaleFlags: ((await call('get_observation')).data as { rumours?: { stale: boolean }[] })?.rumours?.map((r) => r.stale) ?? [],
};

// Stage 6b — letters: inline dueDay, no info-state dating, post-arrival alert, intent-only routing
const received = await call('manage_mail', { action: 'receive', count: 3 });
const letters = st().extendedSystems?.letters?.letters ?? [];
out.letters = {
  receiveOk: received.ok,
  receiveData: received.data,
  letterShape: letters[0] ?? null,
  usesInfoStateExpiry: Object.hasOwn(letters[0] ?? {}, 'expiresYearIndex'),
  alertsAtReceive: lettersAlerts(st()).map((a) => ({ id: a.id, message: a.message, severity: a.severity })),
};
if (letters[0] !== undefined) {
  const first = letters[0];
  const letterTimeline: Record<string, unknown>[] = [];
  const captureLetter = (label: string) => {
    const current = (st().extendedSystems?.letters?.letters ?? []).find((l) => l.id === first.id);
    const alert = lettersAlerts(st()).find((a) => a.id === `letters:${first.id}`);
    letterTimeline.push({
      label,
      clockDay: st().clock.day,
      arrivalDay: first.arrivalDay,
      dueDay: first.dueDay,
      alert: alert ?? null,
      routedTo: current?.routedTo ?? null,
      dispatched: current?.dispatched ?? null,
    });
  };
  captureLetter('at_receive');
  let letterGuard = 0;
  while (st().clock.day < first.arrivalDay && letterGuard < 10) {
    await advanceOneDay();
    letterGuard += 1;
  }
  captureLetter('at_arrival');
  while (st().clock.day < first.dueDay && letterGuard < 20) {
    await advanceOneDay();
    letterGuard += 1;
  }
  captureLetter('at_due');
  await advanceOneDay();
  captureLetter('after_due');
  const opened = await call('manage_mail', { action: 'open', letterId: first.id });
  const routed = await call('manage_mail', {
    action: 'route',
    letterId: first.id,
    toolName: first.requiredAction,
  });
  out.letters.letterTimeline = letterTimeline;
  out.letters.openOk = opened.ok;
  out.letters.routing = {
    ok: routed.ok,
    data: routed.data,
    persistedRoutedTo: (st().extendedSystems?.letters?.letters ?? []).find((l) => l.id === first.id)?.routedTo ?? null,
    persistedDispatched: (st().extendedSystems?.letters?.letters ?? []).find((l) => l.id === first.id)?.dispatched ?? null,
  };
}

// Stage 7/8 — decision effect of a fresh prescription (needs zones) + full year evidence
const soilTest = await call('soil_test', {
  fieldId,
  samplingMode: 'precision_grid',
  composites: 4,
});
const zones = st().fields[0].managementZones ?? st().fields[0].zones ?? [];
const beforeVI = st().fields[0].variableIrrigation ?? null;
const staleRefreshOrder = await call('order_imagery', { fieldId, productId: 'satellite_ndvi' });
const freshOrder = (st().extendedSystems?.imagery?.orders ?? []).at(-1);
const freshPrescribe = await call('apply_imagery_prescription', { orderId: freshOrder?.id });
out.prescriptionDecision = {
  soilTestOk: soilTest.ok,
  soilTestCode: soilTest.code,
  zoneCount: zones.length,
  variableIrrigationBefore: beforeVI,
  staleAlternatives: {
    oldOrderId: order?.id,
    oldPrescriptionWhileStale: 'PRECONDITION_FAILED (see timeline)',
    refreshOrderOk: staleRefreshOrder.ok,
    refreshOrderCode: staleRefreshOrder.code,
    freshOrderId: freshOrder?.id,
    freshOrderValidUntilDay: freshOrder?.validUntilDay ?? null,
    freshPrescriptionOk: freshPrescribe.ok,
    freshPrescriptionCode: freshPrescribe.code,
    freshPrescriptionData: freshPrescribe.data,
  },
  variableIrrigationAfter: st().fields[0].variableIrrigation ?? null,
};

// Advance to end of year through the public clock and collect staleness evidence
let guard = 0;
let maxImageryAlerts = 0;
let daysWithStaleAlert = 0;
let preExpiryAlerts = 0;
while (st().clock.yearIndex === 0 && st().clock.day < 365 && guard < 1700) {
  const alerts = imageryAlerts(st());
  if (alerts.length > 0) daysWithStaleAlert += 1;
  maxImageryAlerts = Math.max(maxImageryAlerts, alerts.length);
  const valid = order === undefined ? 0 : order.orderedYearIndex * 365 + order.validUntilDay;
  const now = st().clock.yearIndex * 365 + st().clock.day;
  if (alerts.length > 0 && now <= valid) preExpiryAlerts += 1;
  await advanceOneDay();
  guard += 1;
}
out.yearEvidence = {
  finalClock: st().clock,
  daysAdvancedInLoop: guard,
  maxImageryAlertsInYear: maxImageryAlerts,
  daysWithStaleAlert,
  preExpiryAlertDays: preExpiryAlerts,
  imageryOrderCount: (st().extendedSystems?.imagery?.orders ?? []).length,
  finalImageryAlerts: imageryAlerts(st()),
  finalVariableIrrigation: st().fields[0].variableIrrigation ?? null,
  navCents: (() => {
    try {
      return (st() as unknown as { nav?: { navCents?: number } }).nav?.navCents ?? null;
    } catch {
      return null;
    }
  })(),
};

console.log(JSON.stringify(out, null, 2));
