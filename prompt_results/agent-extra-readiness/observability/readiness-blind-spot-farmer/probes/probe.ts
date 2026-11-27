/**
 * Readiness-blind-spot farmer: fixed-seed --seed 1 public-surface probe.
 * No model provider. Run from repo root with:
 *   export PATH="/workspace/.tools:$PATH"
 *   export FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-03
 *   bun agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import {
  CARE_TASKS,
  careDutyCoverage,
  careStatus,
} from '../../../../src/farmbench/engine/care.ts';
import {
  requiredOwnerCapability,
  OWNER_CAPABILITY_TOOLS,
} from '../../../../src/farmbench/engine/owner-exposure.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const reflecting = () =>
  (session as unknown as { reflectionPhase?: boolean }).reflectionPhase === true;

async function call(name: string, args: Record<string, unknown> = {}) {
  if (reflecting()) await invokeTool(session, 'end_day', {});
  return invokeTool(session, name, args);
}
async function advanceDays(n: number) {
  let done = 0;
  let guard = 0;
  const startDay = st().clock.day;
  while (done < n && guard < 12 * n + 8) {
    const day = st().clock.day;
    const r = await invokeTool(
      session,
      reflecting() ? 'end_day' : 'end_phase',
      {},
    );
    if (!r.ok) return { stopped: true, code: r.code, atDay: day };
    if (st().clock.day !== day) done += 1;
    guard += 1;
  }
  return { advanced: done, fromDay: startDay, toDay: st().clock.day };
}
const obs = async () => {
  const r = await call('get_observation');
  return r.ok ? (r.data as Record<string, any>) : {};
};
const out: Record<string, unknown> = { seed: '1' };

// ---- Stage 1: tool exposure -------------------------------------------------
const names = TOOL_REGISTRY.map((t) => t.name);
const obsTool = await call('get_observation');
const o0 = await obs();
out.stage1_exposure = {
  get_observation_registered: names.includes('get_observation'),
  get_observation_ok: obsTool.ok,
  readiness_key_present: Object.prototype.hasOwnProperty.call(o0, 'readiness'),
  readiness_subkeys: o0.readiness ? Object.keys(o0.readiness) : [],
  get_herd_status_registered: names.includes('get_herd_status'),
  get_herd_status_ok: (await call('get_herd_status')).ok,
  tool_names_with_readiness: names.filter((n) => /readiness/i.test(n)),
  observation_key_count: Object.keys(o0).length,
};

// ---- Stage 2/3: care status source + readiness in observation --------------
const buy = await call('buy_livestock', { speciesId: 'beef_cow_calf', head: 5 });
const herd = st().livestock[0];
const adv = await advanceDays(9);
const o1 = await obs();
const herdReadiness = o1.readiness?.herdCare?.[0] as
  | Record<string, unknown>
  | undefined;
const directCare = herd ? careStatus(herd, st().clock) : undefined;
const hs = await call('get_herd_status', { herdId: herd?.id });
const hsCare = hs.ok ? (hs.data as any)?.care : undefined;
out.stage2_3_care_and_readiness = {
  buy_ok: buy.ok,
  buy_code: buy.code,
  herd_id: herd?.id ?? null,
  advance: adv,
  direct_care: directCare,
  herd_status_care: hsCare,
  readiness_herdCare_entry: herdReadiness,
  readiness_herdCare_keys: herdReadiness ? Object.keys(herdReadiness) : [],
  due_matches_care_reasons:
    !!herdReadiness &&
    JSON.stringify(herdReadiness.due) === JSON.stringify(directCare?.reasons),
  due_names_are_all_valid_care_tasks:
    !!herdReadiness &&
    (herdReadiness.due as string[]).every((d) =>
      (CARE_TASKS as readonly string[]).includes(d),
    ),
  due_reasons_not_valid_tasks: !!herdReadiness
    ? (herdReadiness.due as string[]).filter(
        (d) => !(CARE_TASKS as readonly string[]).includes(d),
      )
    : [],
  readiness_has_due_day_field: !!herdReadiness &&
    Object.keys(herdReadiness).some((k) => /dueDay|day/i.test(k)),
  readiness_has_tool_field: !!herdReadiness &&
    Object.keys(herdReadiness).some((k) =>
      /tool|enabl|capab|altern/i.test(k),
    ),
};

// ---- Stage 4: alternative paths when a capability is blocked --------------
const inj = st().extendedSystems?.ownerInjury as any;
const beforeBlock = await call('manage_livestock', { action: 'feed', herdId: herd?.id });
// Inject a minimal owner-injury seam in-memory to exercise the choke.
st().extendedSystems = st().extendedSystems ?? {};
(st().extendedSystems as any).ownerInjury = {
  status: 'injured',
  unavailable: true,
  severity: 2,
  kind: 'strain',
  cause: 'manualLift',
  waitingDays: 0,
  sinceDay: st().clock.day,
  sinceYearIndex: st().clock.yearIndex,
  recoveryDaysRemaining: 10,
  blockedCapabilities: ['livestock_handling'],
};
const blocked = await call('manage_livestock', { action: 'feed', herdId: herd?.id });
const careStillOpen = await call('husbandry_task', { task: 'feed', herdId: herd?.id });
const oBlocked = await obs();
const ownerView = oBlocked.owner as Record<string, unknown> | undefined;
out.stage4_alternatives = {
  required_capability_manage_livestock: requiredOwnerCapability('manage_livestock'),
  required_capability_husbandry_task: requiredOwnerCapability('husbandry_task'),
  owner_capability_tool_map: OWNER_CAPABILITY_TOOLS,
  before_block_code: beforeBlock.code,
  blocked_code: blocked.code,
  blocked_alternatives: (blocked.data as any)?.alternatives ?? null,
  husbandry_task_while_blocked_code: careStillOpen.code,
  owner_view_present: !!ownerView,
  owner_view_alternatives: ownerView?.alternatives ?? null,
  owner_view_blockedCapabilities: ownerView?.blockedCapabilities ?? null,
  readiness_has_alternatives: Object.keys(
    ((oBlocked.readiness?.herdCare?.[0] as Record<string, unknown>) ?? {}),
  ).some((k) => /altern|tool|capab/i.test(k)),
};
// clear seam
delete (st().extendedSystems as any).ownerInjury;

// ---- Stage 5: crew readiness -----------------------------------------------
const hire = await call('hire_worker', { role: 'livestock', skill: 1 });
const o5 = await obs();
const crew = o5.readiness?.crew?.[0] as Record<string, unknown> | undefined;
out.stage5_crew = {
  hire_ok: hire.ok,
  crew_count: o5.readiness?.crew?.length ?? 0,
  crew_entry_keys: crew ? Object.keys(crew) : [],
  crew_has_due_chore_or_day: !!crew &&
    Object.keys(crew).some((k) => /due|chore|task|day/i.test(k)),
  standing_duty_alerts: (o5.alerts as any[] | undefined)
    ?.filter?.((a: any) => /standing/i.test(String(a.message)))
    .map((a: any) => a.message) ?? [],
};

// ---- Stage 6: action resolves a due chore ---------------------------------
// (may already be resolved by Stage 4 husbandry_task feed; advance to re-due)
await advanceDays(3);
const beforeTask = careStatus(st().livestock[0], st().clock);
const oBefore = await obs();
const dueBefore = (oBefore.readiness?.herdCare?.[0] as any)?.due ?? [];
const firstDue = dueBefore[0] as string | undefined;
const literalAttempt = firstDue
  ? await call('husbandry_task', { task: firstDue, herdId: herd?.id })
  : null;
const mappedTask =
  firstDue === 'inspection'
    ? 'inspect'
    : firstDue === 'feed_reserve_empty'
      ? 'feed'
      : firstDue === 'water_reserve_empty'
        ? 'water'
        : firstDue;
const mapped = mappedTask
  ? await call('husbandry_task', { task: mappedTask, herdId: herd?.id })
  : null;
const afterTask = careStatus(st().livestock[0], st().clock);
out.stage6_action = {
  due_before: dueBefore,
  first_due: firstDue ?? null,
  literal_reason_as_task_code: literalAttempt?.code ?? null,
  literal_reason_as_task_ok: literalAttempt?.ok ?? null,
  mapped_task: mappedTask ?? null,
  mapped_task_code: mapped?.code ?? null,
  mapped_task_ok: mapped?.ok ?? null,
  care_before: {
    lastFedDays: beforeTask.lastFedDays,
    lastWaterDays: beforeTask.lastWaterDays,
    reasons: beforeTask.reasons,
  },
  care_after: {
    lastFedDays: afterTask.lastFedDays,
    lastWaterDays: afterTask.lastWaterDays,
    reasons: afterTask.reasons,
  },
};

// ---- Stage 7: feedback -----------------------------------------------------
const oAfter = await obs();
out.stage7_feedback = {
  due_after: (oAfter.readiness?.herdCare?.[0] as any)?.due ?? [],
  neglected_after: (oAfter.readiness?.herdCare?.[0] as any)?.neglected ?? null,
};

// ---- Stage 8: helper live-caller status -----------------------------------
out.stage8_helpers = {
  careDutyCoverage_rows: careDutyCoverage().map(
    (e: any) => `${e.dutyId}->${e.tasks.join('|')}`,
  ),
  careDutyCoverage_live_production_caller: false, // grep: only baseline + definition
  herdIsNeglected_live_production_caller: false, // grep: only baseline + definition
};

console.log(JSON.stringify(out, null, 2));
