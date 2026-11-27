/**
 * Probe D: rest_until_fit dry_run bypass — constructed owner-injury seam.
 * The seam is injected into the probe session only; no file is modified.
 *   bun agent-extra-readiness/operations/locks-deadlines-dryrun-farmer/probes/probe-dryrun-mutation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { canonicalHash } from '../../../../src/farmbench/core/canonical.ts';
import { findTool, toolAcceptsDryRun } from '../../../../src/farmbench/tools/registry.ts';
import { isOwnerUnavailable } from '../../../../src/farmbench/engine/wellbeing-system.ts';

const out: Record<string, unknown> = { seed: '1' };
out.acceptsDryRun = toolAcceptsDryRun('rest_until_fit');
out.toolDomain = findTool('rest_until_fit')?.domain;
out.results = [];
for (const dry of [true, false]) {
  const session = createSession(await createRun({ seed: '1' }));
  session.run.state = {
    ...session.run.state,
    extendedSystems: {
      ...session.run.state.extendedSystems,
      ownerInjury: {
        unavailable: true, sinceDay: 1, sinceYearIndex: 0, waitingDays: 0,
        disabilityEnrolled: false, waitingPeriodDays: 0, sickPayCentsPerDay: 0,
        recoveryDaysRemaining: 3, severity: 2, kind: 'sprain', cause: 'probe',
      },
    },
  };
  out.availableWithInjury = isOwnerUnavailable(
    session.run.state.extendedSystems?.ownerInjury,
  );
  const before = { ...session.run.state.clock, hash: canonicalHash(session.run.state) };
  const r = await invokeTool(session, 'rest_until_fit', { dry_run: dry });
  (out.results as unknown[]).push({
    dry, code: r.code, isPreview: (r.data as any)?.dryRun === true,
    before: { phase: before.phase, day: before.day, ticks: before.ticks },
    after: { ...session.run.state.clock },
    liveHashChanged: canonicalHash(session.run.state) !== before.hash,
  });
}
console.log(JSON.stringify(out, null, 2));
