# Verification method and evidence

## Scope

Audit of the bounded resume/cancel slice for paused and overdue work orders
(`prompts/extra-prompts/operations/07-carryover-resume-farmer.md`), re-derived
against the current tree on 2026-12-29. Out of scope: farmer home life,
post-death succession, nutrient/market tech trees.

## Docs read

Root `README.md` plus the non-test `lat.md` design docs (specifically
`lat.md/scheduler.md` including `#Carry-over and resume`,
`lat.md/simulation.md`, `lat.md/tools.md`, `lat.md/runner-internals.md`,
`lat.md/architecture.md`, `lat.md/core-primitives.md`, `lat.md/tool-domains.md`,
`lat.md/tool-catalog.md`, `lat.md/season-workflows.md`, `lat.md/machinery-labor.md`,
`lat.md/finance-night.md`, `lat.md/finance.md`, `lat.md/invariants.md`,
`lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/design-decisions.md`,
`lat.md/error-model.md`, `lat.md/public-api.md`, `lat.md/glossary.md`,
`lat.md/testing.md`, `lat.md/cli-commands.md`, `lat.md/cli-and-operations.md`,
`lat.md/engine-support.md`, `lat.md/persistence.md`, among others). The
`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees were not
read, per the prompt.

## Source anchor check

Every symbol referenced by the prompt was resolved in the current tree:

| anchor | file | occurrences (src) |
|---|---|---|
| `setResumeConditions` | `src/farmbench/engine/scheduler/carry-over.ts` | 3 |
| `resumeConditionsMet` | `src/farmbench/engine/scheduler/carry-over.ts` | 3 |
| `autoResumeDecision` | `src/farmbench/engine/scheduler/carry-over.ts` | 12 |
| `OVERDUE_AUTO_CANCEL_DAYS` | `src/farmbench/engine/scheduler/carry-over.ts` | 4 |
| `MACHINE_HOLD_DAYS` | `src/farmbench/engine/scheduler/carry-over.ts` | 4 |
| `buildObservation` | `src/farmbench/engine/observe.ts` | 4 |
| `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts` | 2 |

All exported helpers named by `lat.md/scheduler.md#Carry-over and resume` were
checked for live callers. One pair has no live caller:
`pausedKindForReason` / `isPausedKind` (only `tests/unit/w3-power.test.ts`).

## Probe execution

All probes are fixed-seed `--seed 1` and captured under `probes/`:

1. **`probes/probe-orientation-conditions.seed1.ts`** — public dispatcher
   (`createRun` → `createSession` → `invokeTool`). Creates a haul order, activates
   it with `grain_truck_25t`/`W-owner`, pauses it with a weather reason, sets an
   impossible resume gate, reads the observation/`get_work_orders`, checks
   `get_work_order_resume`, tries a blocked `resume_work_order`, clears the gate,
   and resumes. Proves: orientation, gate persistence, false-positive rejection,
   gate hold, clear/resume, resume telemetry.
2. **`probes/probe-night-bounds.seed1.ts`** — seed-1 starting state driven
   through the real `createSchedulerSystem` Night tick with constructed clocks.
   Proves: machine hold release at age 6 (not 5), paused TTL cancel at exactly
   age 21 with `STALE_PAUSED_ORDER` notice, overdue bump cap 7, overdue cancel at
   22 days overdue, weather pause auto-resumes at Night while operator pause
   holds, and no ledger post on stale cancel.
3. **`probes/probe-repair-bypass.seed1.ts`** — seed-1 starting state driven
   through `createMachinerySystem`. Proves: a paused order past the 21-day cap
   with an unmet resume gate that `autoResumeDecision` would cancel is reactivated
   by `completeReadyRepairs`.

The probes are source-level engine drivers (not provider sessions) and do not
call any live model provider.

## Environment limitation (365-day season)

A full 365-day live dispatcher year was **not executed**. One simulated day
(`advance_one_day`) costs ~14 s wall-clock in this environment (measured:
14,220 ms), so a 365-day season would take well over an hour of pure simulation,
which is impractical here. Instead:

- the committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` was inspected (seed 1: `completed`,
  profit `-23045970` cents, final hash `362bcd64…`) — it contains 12 mechanic
  scenarios, none of which exercises pause/resume/overdue carry-over;
- the bounded rules were verified at exact day boundaries with seeded engine
  ticks (no multi-day sleep),
- source verification covers the wiring to the 365-day tick order.

This limitation is recorded as finding F10 and in
[08-evidence-settlement.md](08-evidence-settlement.md).

## Evidence-class summary

- `source-verified`: all symbol/caller chains in this report.
- `runtime-probed (dispatcher)`: probe 1 (orientation/gate/resume).
- `runtime-probed (seeded tick)`: probes 2 and 3 (bounds/bypass).
- `reference-artifact`: `docs/reference/scripted-year-baseline.json` inspection.

## Post-fix verification (2026-12-31)

Commands executed against the current tree after implementing the findings:

| command | result |
|---|---|
| `bun test tests/unit/engine/paused-order-carryover.test.ts` | **pass** — 22 pass, 0 fail (15 original + 7 new regression tests) |
| `bun test tests/unit/engine/queue-discipline.test.ts` | **pass** — 13 pass, 0 fail |
| `bunx biome check <11 touched files>` | **pass** — 0 errors, 11 pre-existing `noShadow` warnings |
| `bunx tsc --noEmit -p tsconfig.carryover-check.json` | **pass** — exit 0 |
| `lat check` | no new errors for `lat.md/scheduler.md` (288 pre-existing repo-wide errors unchanged; scheduler line 53 link errors are pre-existing) |
| `bun run probes/probe-orientation-conditions.postfix.ts` | **pass** — `paused_weather`, `carryoverHasResumeConditions: true`, `RESUME_CONDITIONS_UNMET`, final `active` |
| `bun run probes/probe-night-bounds.seed1.ts` | **pass** — `ledgerPostingsBeforeCancel: 1` → `ledgerPostingsAfterCancel: 2`; overdue cancel at `overdueDays: 21` (day 22) |
| `bun run probes/probe-repair-bypass.seed1.ts` | **pass** — repair-completion order now `cancelled` (not `active`) |

Notes:

- The original orientation probe (`probe-orientation-conditions.seed1.ts`) makes
  11 tool calls while a session phase caps at 10 rounds, so in the current tree
  the session auto-advances its phase before the final resume; the final order
  is then dispatched/completed. The concise postfix probe confirms the same
  assertions (gate code, carry-over gate visibility, clear-and-resume) within
  the round budget without overwriting the original capture.
- `tests/unit/engine/p2-capacity-night-controls.test.ts` was updated to expect
  `RESUME_CONDITIONS_UNMET`; the file currently also has pre-existing failures
  from unrelated tree changes (`start_work_order` PRECONDITION_FAILED
  SMOKE_RESTRICTED on seed `p2-resume-gate`, a clock-invariant fixture issue,
  and an `IMPLEMENT_INCOMPATIBLE` fixture) which are out of this report's scope.
- No golden/reference regeneration commands (`bun run golden:update`,
  `bun run reference:year`, `bun run api:manifest`) were run.
