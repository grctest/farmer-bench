# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
every enterprise's orders make progress, or is arbitration cosmetic?

**Runtime status:** not re-probed (no `--seed 1` dispatcher probe per operator
constraint). Evidence below is file/symbol and committed-artifact based.

## Observable progress (committed + source)

- `get_observation` projects each non-terminal order with `status`,
  `progressPct`, `priority`, `enterpriseId`, `dueDay`, `createdTick` and, for
  queued orders, `fairness.{waitTicks, starvationWaitTicks, longestWaiting}`
  (`src/farmbench/engine/observe.ts:1949–1982`;
  `src/farmbench/engine/observe-views.ts:4819–4864`). An agent can watch a
  low-priority enterprise's `waitTicks` climb past the threshold and then see
  its `status` flip to `active`/`complete`.
- `get_work_orders` returns full raw order records, including
  `overdueBumps`, `stale`, `lastProgressTick`, `completedMachineIds` context
  (`src/farmbench/tools/registry/observe.ts:450–469`).
- Dispatch effects are real: `WORK_ORDER_COMPLETE`, `WORK_ORDER_PAUSED`,
  `WORK_ORDER_REASSIGNED`, `CAPACITY_SHORTFALL`, `WORK_ORDER_MASK_FALLBACK`,
  and deferred crop-settlement notices are emitted through `applyEffects`
  (`index.ts:1557–1559`; effect sites throughout 655–1580).
- Ledger settlement is real: `postWorkOrderCosts` (`index.ts:2127–2204`) posts
  fuel/wear; `recordCompletedWorkOrder` (2540) writes the operations log;
  `applyCropWorkOrderCompletion` (2689) settles yield/lots; seed inventory and
  expense are consumed exactly once at dispatch (1440–1504).
- `lat.md/web-client.md#Work orders desk` (line 1232) confirms the human UI
  shows "status groups, priority queue with fairness notes."
- The 365-day × 4-phase horizon is fixed by `simulation.md#Absolute day and
  horizons` (1,460 ticks) and `season-workflows.md#Planning`, so a full season
  gives the starvation escape roughly 36 opportunities.

## What is missing

1. **No committed per-enterprise fairness metric.**
   `docs/reference/scripted-year-baseline.json` (schemaVersion 2) records
   `openingNavCents`, `terminalNavCents`, `profitCents`, `finalHash`,
   `harvestedCropLots` and `mechanicScenarios[].toolCodes`, but a grep for
   `fairness|waitTicks|enterprise|priority|starvation` finds nothing. There is
   no per-enterprise dispatch count, wait percentile, or starvation incident
   count in any committed artifact. This is the prior audit's F5, still open.
2. No `WORK_ORDER_SELECTED` effect records *why* a given order won arbitration
   (stage 6), so replay evidence must be inferred from status transitions.
3. `lat.md/scheduler.md` describes the comparator and starvation escape but
   does not state an expected fairness SLA (e.g. "no enterprise waits more than
   40 ticks"), so there is no published claim to verify against.

## Fix

- Add a bounded `dispatchFairness` block to the reference-year report and
  `ScriptedRunResult`: per-enterprise `dispatched`, `completed`, `maxWaitTicks`,
  `p95WaitTicks`, `starvationEscapes`. Derive it from the observation's
  `fairness` read at each tick; do not add new RNG streams (would change
  hashes) — collect it as side-band telemetry alongside `toolCodes`.
- Emit the `WORK_ORDER_SELECTED` effect from stage 6 so the decision reason is
  in the session transcript.
- State the fairness SLA in `lat.md/scheduler.md#Scheduling loop`, and record
  it as a provisional-interim band (as `runner-scripts.md` does for driver
  bands) rather than a hard guarantee.
