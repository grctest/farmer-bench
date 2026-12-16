# Stage 1 — Orientation

Question: does the agent see the night-pass order, delegation review state and payroll inputs?

## What works

- **source-verified** the pass order is the canonical tick order in `engine/tick.ts:26-43`
  (`... machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`),
  so labour/delegation precede the finance close and scoring on the same Night tick.
- **source-verified** task assignments carry `status`, `reviewState`, `reviewSource` and worker id
  (`taskAssignments` on `FarmState`), and `verify_task` is the registered review tool.
- **source-verified** payroll inputs (`payAccruedCents`, `hourlyWageCents`, `withheldPayCents`,
  `reviewState`) are on the worker record and surfaced by the labour/performance views
  (`tools/registry/labor-performance.ts`), and the settlement report exposes wages payable.
- **source-verified** the observation publishes deadline and notice slices, including the
  critical-task withholding notice.

## Gaps

- The Night pass order is not published as a named list; it is implied by the system array and by `runNightDomainPasses`' body.
- Unreviewed critical items are not summarized as a "pending review" block with ids and hours before the Night that will fail them.

## Fix

- Export the Night domain pass list as an ordered constant and add `pendingCriticalReviews: [{ taskId, workerId, hours }]` to the observation.
