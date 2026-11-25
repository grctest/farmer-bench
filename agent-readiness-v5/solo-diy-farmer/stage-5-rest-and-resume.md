# Stage 5 — Rest and resume

## Intent and design citations

`lat.md/simulation.md#Sleep and multi-day advance`, `lat.md/scheduler.md#Carry-over and resume`, and `lat.md/finance.md#Night settlement` define day stepping, sleep, carry-over, auto-cancel, and ordered Night obligations.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | `end_phase`, `end_day`, `reflect`, `advance_one_day`, and `rest_until_fit` are registered in `src/farmbench/tools/registry/clock.ts` and `registry/labor.ts`. |
| Availability | Partial | `end_day` is phase `*` but functionally valid only in reflection; `advance_one_day` is the explicit full-day tool. `rest_until_fit` is available only during full unavailability. |
| Dispatcher route | Partial | `end_day` outside reflection returns `NOT_IN_REFLECTION` with a skipped-day preview; `advance_one_day` advances to the next morning (`src/farmbench/runner/dispatcher.ts:1225`, `:1251`). Neither path consistently enforces the attempt horizon. |
| State mutation | Works with limits | Every phase goes through `endPhase` → `runTick`; multi-day sleep advances phase-by-phase and commits each phase (`src/farmbench/runner/phase-advance.ts:275`). |
| Scheduler / capacity | Partial | Night carry-over exempts owner-injury pauses from the 21-day stale cancel and resets their pause clock while unavailable (`src/farmbench/engine/scheduler/index.ts:1302`). After recovery, the order remains a manual operator pause. |
| Night settlement | Works | `createFinanceSystem` runs the fixed ordered Night sequence (`src/farmbench/engine/finance-system.ts:86`); labor Night passes run on owner-only farms. |
| Observation | Partial | Paused orders and previous-day outcomes are visible. A recovered `paused_operator` order has no specific enabling tool, and critical non-zone hazards do not wake sleep. |
| Invariants | Works structurally | Clock, scheduler, owner, ledger, and scheduled-item invariants run at validated boundaries. They do not prevent horizon overshoot. |
| Economics | Works with calibration limits | Rent, upkeep, insurance, tax, debt, and lease payments settle in order. Starting rent is understated by the `0.12` factor (F17). |
| 365-day feasibility | Partial | Orders can survive injury/rest, and the normal phase cascade is complete. Horizon bypass, wake blind spots, and manual post-recovery resume prevent a strict verdict. |

## What works

- `MAX_END_DAY_TRANSITIONS = PHASES.length + 1` bounds day cascades (`src/farmbench/runner/phase-controller.ts:26`).
- Sleep requests are limited to 1–30 days, advance through normal ticks, suppress reflection windows explicitly, and record wake reason (`phase-controller.ts:53`; `phase-advance.ts:275`).
- `end_day` no longer silently skips a quiet morning; prior N2 is FIXED.
- Owner-injury pauses are not destroyed by the 21-day stale-pause cap while the owner remains unavailable; prior S6 is materially FIXED.
- `autoResumeDecision` is wired into Night and scheduler tools, with absolute-day windows, resume gates, and sunk-cost cancellation (`src/farmbench/engine/scheduler/carry-over.ts:468`; `src/farmbench/engine/scheduler/index.ts:1419`).

## Broken or missing

### F05 — High — terminal horizon guard is incomplete

A normal transition from the last simulated day to the target morning is correct. The defect is that `advance_one_day` has no at-terminal guard and is not final-only in `invokeBatch`, so it can be invoked twice or invoked again after the target. `end_phase {wake_in_days:1}` bypasses the plain terminal guard; a zero-remainder multi-day sleep is clamped to one; budget auto-close advances directly. These routes can move past `horizonEndAbsoluteDay` at the terminal boundary, and season scoring then uses the overshot state.

### F09 — High — rest can sleep through critical standard-run hazards

The wake list is zone/pen/withdrawal-only. The canonical standard farm has no zones or cohorts, so critical feed, finance, incident, and power alerts do not interrupt `rest_until_fit` or general multi-day sleep.

### F12 — Medium — recovery alternatives are not phase-aware

A blocked owner outside reflection can be offered `end_day`, which is registered but rejects the call. `advance_one_day` is not offered. Observation guidance also advertises `rest_until_fit` during convalescence when the tool is unavailable.

### F16 — Medium — recovered owner orders need an undiscoverable manual resume

When the owner recovers, Night changes `pausedReason` from `paused_owner_injury` to `owner recovered` but leaves the order `paused_operator` (`src/farmbench/engine/scheduler/index.ts:1330`). `autoResumeDecision` never auto-resumes operator pauses, and the scheduler's special automatic path only handles machine breakdowns (`scheduler/index.ts:1025`). The observation alert for a generic `paused_operator` has no `enablingTool` (`src/farmbench/engine/observe-views.ts:1693`). The order survives, but the agent must infer that `activate_work_order`/`resume_work_order` is required.

### F20 — Low — `pause_work_order` ignores the published pause classifier

The handler always passes pause kind `operator`, even for `reason:'rain'` (`src/farmbench/tools/registry/scheduler.ts:378`). `pausedKindForReason` exists (`src/farmbench/engine/scheduler/carry-over.ts:209`) but is not called. A weather pause therefore will not auto-resume and can age toward the wrong cancellation policy.

## Exact fix direction

- Apply a single absolute-day horizon guard before every transition, including `advance_one_day`, all sleep sizes, and budget auto-close; return a terminal `LIMIT_REACHED` without moving the clock.
- Add critical reserve, finance, incident, power, and machinery alerts to the wake set, with stable IDs.
- Offer `advance_one_day` outside reflection and `end_day` only in reflection; compute expected recovery in absolute days.
- Emit a `paused_owner_recovered` alert naming `activate_work_order`/`resume_work_order`, or auto-resume after re-validation when the owner is fit and capabilities permit.
- Use `pausedKindForReason` in the pause tool and preserve the selected pause class in state.

## Stage verdict

**PARTIAL.** Rest, Night settlement, and injury-pause survival are wired. Horizon overshoot, unsafe sleep wake behavior, and post-recovery discoverability remain open.
