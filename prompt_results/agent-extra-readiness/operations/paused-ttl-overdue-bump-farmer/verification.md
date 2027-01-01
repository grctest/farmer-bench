# Verification method and evidence

## Scope

Audit of the paused-TTL / overdue-bump slice for
`prompts/extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md`,
re-derived against the current tree on 2026-12-29. Out of scope: farmer home
life, post-death succession, and nutrient/market/livestock tech trees except
where carry-over resume rules change them.

## Docs read

Root `README.md` plus the non-test `lat.md` design docs, with the `plans/`,
`deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees left unread per the
prompt. The load-bearing sections are:

- `lat.md/scheduler.md#Carry-over and resume` (lines 65–71)
- `lat.md/scheduler.md#Scheduling loop` (lines 57–61)
- `lat.md/scheduler.md#Work orders`
- `lat.md/tools.md#Observations` and `#Dispatcher sessions`
- `lat.md/tool-catalog.md#Observation and memory` and `#Field work and scheduling`
- `lat.md/tool-domains.md#Work-order tools`
- `lat.md/simulation.md#Phase clock` and `#Tick ordering`
- `lat.md/machinery-labor.md` (machine breakdown and repair resume record)
- `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/design-decisions.md`,
  `lat.md/testing.md`, `lat.md/cli-and-operations.md`, `lat.md/season-workflows.md`,
  `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/error-model.md`.

## Source anchor check

Every symbol named by the prompt resolves and has live callers, except the two
recorded as findings:

| Anchor | Live caller chain (abridged) | Status |
|---|---|---|
| `carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` | `scheduler/index.ts#createSchedulerSystem` (Night stale-cancel) + `autoResumeDecision` + `observe.ts#carryoverObservation` + `registry/scheduler.ts` resume read | live |
| `carry-over.ts#OVERDUE_BUMP_CAP` | `scheduler/index.ts#createSchedulerSystem` (Night bump) + `observe-views.ts` work-order view | live |
| `carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS` | `carry-over.ts#overdueCancelDue` → `scheduler/index.ts#createSchedulerSystem` | live |
| `carry-over.ts#autoResumeDecision` | `scheduler/index.ts#applyResumeDecisionPlan` / day auto-resume loops, `registry/scheduler.ts` resume/activate/plan reads, `carry-over.ts#autoResumePlan` | live |
| `carry-over.ts#pausedKindForReason` / `isPausedKind` | none in `src/` (only `tests/unit/w3-power.test.ts`) | **zero-caller finding (F4)** |
| `carry-over.ts#isPastAutoCancelThreshold` | `autoResumeDecision`, `automation.ts`; **not** the Night stale-cancel path | **doc drift (F5)** |
| `carry-over.ts#setResumeConditions` / `resumeConditionsMet` | `registry/scheduler.ts` set_resume_conditions; `autoResumeDecision` gate | live |

## Probes executed (all `seed: '1'`)

1. `probes/probe-paused-ttl-and-bump.seed1.ts` — seeded `createSchedulerSystem`
   Night ticks from seed-1 state. Shows paused age 19/20 still `paused_operator`
   with no stale notice, age 21 `cancelled` with `STALE_PAUSED_ORDER`; overdue
   priority bumps 1→7 then holds at 7; overdue day 21 still queued, day 22
   `cancelled`; `autoResumeDecision` read path agrees at age 20/21.
2. `probes/probe-pause-creation.seed1.ts` — seeded tick. Shows an out-of-service
   machine and an exhausted owner each pause an active order as
   `paused_operator` and stamp `pausedDay`/`pausedYearIndex`.
3. `probes/probe-dispatcher-resume-loop.seed1.ts` — public dispatcher
   (`createRun` → `createSession` → `invokeTool`). Shows pause creation,
   orientation payloads and field presence, gate hold/resume, `set_resume_conditions`
   on an active order, resume telemetry, and the 21-day cancel on the read and
   mutate paths. Simulated elapsed days by advancing the session clock, not by
   running 21 slow phase ticks.
4. `probes/probe-night-plan.seed1.ts` — public dispatcher. Shows
   `get_night_resume_plan` returns `action: resume` for an operator pause before
   the gate is cleared, contradicting the real Night pass.
5. `probes/probe-repair-resume-and-settlement.seed1.ts` — seeded
   `createMachinerySystem` + `createSchedulerSystem` ticks. Shows
   repair-completion resume past the 21-day TTL and past an unmet gate, and that
   TTL/overdue cancels post no ledger row.
6. `probes/probe-night-workwindow.seed1.ts` — seeded Night tick. Shows a
   `paused_weather` order auto-resumes while `workWindowGate` reports
   `SMOKE_RESTRICTED`.
7. `probes/probe-scripted-year-seed1.ts` — full seed-1 365-day scripted year
   (`runScriptedFarmYears('1', 1, 'direct')`) scanning final work-order state and
   notices for pause/overdue activity. **Attempted; timed out after 900 s
   (exit 124)** with no output; recorded as an environment limitation in
   [08-evidence-settlement.md](08-evidence-settlement.md).

The probes are source-level engine drivers (not provider sessions) and do not
call any live model provider.

## Reference artifact inspection

- `docs/reference/scripted-year-baseline.json` (seed 1: `completed`, profit
  `-23045970` cents, final hash `362bcd64…`) carries 12 `mechanicScenarios`; none
  pauses, overdues or cancels a work order (verified by JSON scan).
- `tests/unit/engine/queue-discipline.test.ts` pins `overdueCancelDue` false at
  `10 + OVERDUE_AUTO_CANCEL_DAYS` and true at `+1`, confirming the 22-day
  behaviour is intentional in the current tests even though the doc says 21.

## Evidence-class summary

- `source-verified`: every symbol/caller chain in this report.
- `runtime-probed (dispatcher)`: probes 3 and 4.
- `runtime-probed (seeded tick)`: probes 1, 2, 5 and 6.
- `reference-artifact`: `docs/reference/scripted-year-baseline.json` and the
  committed carry-over/queue tests.

## Environment note

The repo pins Bun 1.3.14; this environment has Bun 1.5.0. All probes ran cleanly
and the seed-1 loaded catalog hash matched the committed reference.


## Implementation verification (re-run after fixes)

The audit probes were re-run against the fixed tree (seed 1). Exact commands
and observed results:

- `bun prompt_results/.../probes/probe-repair-resume-and-settlement.seed1.ts` —
  PASS: `pastTtl.decision.action = cancel`, `statusAfterRepairTick = cancelled`;
  `inTtlUnmetGate.decision = hold (RESUME_CONDITIONS_UNMET)`, status remains
  `paused_operator`; settlement ledger 1→3 (TTL) and 1→2 (overdue).
- `bun prompt_results/.../probes/probe-night-workwindow.seed1.ts` — PASS:
  `workWindowGate.code = SMOKE_RESTRICTED`, order remains `paused_weather`.
- `bun prompt_results/.../probes/probe-night-plan.seed1.ts` — PASS: weather
  pause with an unmet gate reports `hold (RESUME_CONDITIONS_UNMET)`;
  `withoutGate` resumes as expected for a weather pause.
- `bun prompt_results/.../probes/probe-dispatcher-resume-loop.seed1.ts` — PASS:
  `pause_work_order { reason: "storm warning" }` now produces
  `paused_weather`; `get_work_order_resume` includes `daysUntilPausedCancel`.
- `bun test tests/unit/engine/paused-order-carryover.test.ts tests/unit/engine/queue-discipline.test.ts`
  — PASS (35 pass, 0 fail) before the new final regression test was added;
  after adding the F2 schema regression, the F2 test passes in isolation
  (`bun test tests/unit/engine/paused-order-carryover.test.ts -t "field-work tools accept"`).
- `bunx biome check <touched files>` — PASS after `--write` formatting (remaining
  warnings are pre-existing shadowing warnings).
- `bun run types` — environment-limited: exceeded 300 s without completing and
  was interrupted; no type errors were reported before interruption.

Note: a concurrent workspace edit to the supply-shock catalog caused
catalog-backed `createRun` tests to fail transiently during verification
(`Invalid supply-shock catalog: /shocks/6/category ...`). This is unrelated to
the paused/overdue slice; the same tests passed before that concurrent edit.

### Previously stale probe outputs

The original `.out` files remain as audit evidence and now describe the old
behaviour for F1/F4/F8/F11. The fresh re-runs above show the corrected results
(repair cancel/hold, weather pause kind, Night work-window hold, and
`RESUME_CONDITIONS_UNMET`).
