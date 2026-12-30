# Findings and fixes

Severity-ranked for the bounded carry-over / resume lens. Each finding cites a
file/symbol pair (plus live-caller chain where relevant) or a fixed-seed `--seed 1`
probe.

| # | Severity | Finding | Evidence class |
|---|---|---|---|
| F1 | **High** | Repair-completion resume bypasses `autoResumeDecision` | runtime-probed (seeded tick) + source-verified |
| F2 | **High** | "Stale pause auto-cancelled with sunk cost" never settles | runtime-probed (seeded tick) + source-verified |
| F3 | Medium | `pause_work_order` hardcodes `operator`; `pausedKindForReason` has no live caller | runtime-probed (dispatcher) + source-verified |
| F4 | Medium | Night auto-resume plan omits the work-window gate | source-verified |
| F5 | Medium | Carry-over observation omits `resumeConditions`; `machineHoldRemainingDays` off by one | runtime-probed (dispatcher) |
| F6 | Medium | Overdue cancel fires at 22 days, paused TTL at 21 (`>` vs `>=`) | runtime-probed (seeded tick) + source-verified |
| F7 | Low | Decision order differs from the doc (window hold before window-close cancel) | source-verified |
| F8 | Low | `set_resume_conditions` writes to non-paused orders and advertises a noisy schema | runtime-probed (dispatcher) + source-verified |
| F9 | Low | Unmet resume condition reports `FIELD_NOT_TRAFFICABLE` | runtime-probed (dispatcher) |
| F10 | Low | No seed-1 reference scenario for paused/overdue carry-over | reference-artifact |

---

## F1 (High) — Repair-completion resume bypasses `autoResumeDecision`

**File/symbol:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs`
(`resumeWorkOrder` at ~line 1170), consumed from
`createMachinerySystem`'s tick (`completeReadyRepairs(next, clock)` at ~line
277).

**Live-caller chain:**
`src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine` tool) →
`src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` (captures every
`paused_operator` order on the machine) → stored on the machine as
`repairResumeWorkOrderIds` → `completeReadyRepairs` reads it when
`readyTick <= clock.ticks` and calls `resumeWorkOrder(order, order.operatorId,
clock.ticks)` with **no** `autoResumeDecision` call.

**Observed:** `probes/probe-repair-bypass.seed1.out` — seed-1 order past its
21-day cap with `resumeConditions: { min_soil_temp: 50 }` had
`autoResumeDecision → cancel (WEATHER_WINDOW_CLOSED, "paused 29 days, past the
21-day cap")`, yet the same order became `active` after the machinery tick.

**Fix:** in `completeReadyRepairs`, before resuming each `resumeIds` entry,
evaluate the same shared decision used everywhere else:

```ts
const decision = autoResumeDecision(order, {
  currentDay: clock.day,
  currentYearIndex: clock.yearIndex,
  windowOpen: resumeWindowOpen(order, clock.day, clock.yearIndex),
  operatorAvailable: operatorCanResumeRepair(state, order.operatorId!),
  allowOperatorResume: true,
  observed: observedConditionsForOrder(state, order, clock, seed),
  workWindow: workWindowGate(state, 'outdoor'),
});
```

Only `resume` may call `resumeWorkOrder`; `cancel` must route through
`applyResumeCancel`; `hold` leaves the order paused. The scheduler's existing
"machine breakdown recovery" loop (which already gates correctly) can then act
as the fallback.

---

## F2 (High) — Sunk cost is never settled on cancellation

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
(`sunkCostCents: 0` at lines ~682 and ~717),
`#applyResumeCancel` (`const cost = Math.max(0, Math.round(sunkCostCents))`),
and `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~line 2375)
which calls `cancelWorkOrder(carried, 'stale_paused_order')` with no settlement.

**Observed:** `probes/probe-night-bounds.seed1.out` — the age-21 stale cancel
leaves `ledgerPostingsBeforeCancel: 1` and `ledgerPostingsAfterCancel: 1`.
`src/farmbench/validity/exploits.ts` hard-codes the `stale_pause` expectation
from `input.sunk ?? { sunkCostCents: 80_000 }` (line ~405) rather than reading
engine settlement, so the exploit claims a loss the engine never posts.

**Fix:** derive a real cost inside `autoResumeDecision` from persisted order
state (or a published `CANCELLATION_FEE_CENTS` constant) and set `sunkCostCents`
in both cancel branches; route the Night stale-cancel and overdue-cancel branches
through `applyResumeCancel(state, order, reason, clock, decision.sunkCostCents)`
instead of `cancelWorkOrder` directly; and make `exploits.ts#stale_pause` read
the posted ledger delta instead of a constant.

---

## F3 (Medium) — `pause_work_order` always creates an operator pause; the pause-kind helper has no live caller

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
→ `pause_work_order` handler (lines ~462–503) passes the literal `'operator'` to
`pauseWorkOrder`; `src/farmbench/engine/scheduler/carry-over.ts#pausedKindForReason`
and `#isPausedKind` have no `src/` caller (only `tests/unit/w3-power.test.ts`).

**Observed:** `probes/probe-orientation-conditions.seed1.out` —
`pause_work_order` with `reason: "storm warning"` returns
`pausedStatusAfterWeatherReason: "paused_operator"`. The Night pass therefore
never auto-resumes it (operator pauses hold).

**Fix:** in `pause_work_order`, call
`pausedKindForReason(reason)` (or add an explicit `kind` input validated with
`isPausedKind`) and pass that to `pauseWorkOrder`:

```ts
const kind = isPausedKind(input.kind) ? input.kind : pausedKindForReason(reason);
const paused = pauseWorkOrder(order, kind, reason, state.clock.day, state.clock.yearIndex);
```

---

## F4 (Medium) — Night auto-resume plan omits the work-window gate

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`
— the `autoResumePlan` callback (~line 2483) builds a context without
`workWindow`, unlike `src/farmbench/tools/registry/scheduler.ts#resumeContextFor`
and the day dispatch loop.

**Fix:** add `workWindow: workWindowGate(working, 'outdoor')` to the Night
context so the `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` / `TRAFFICABILITY` hold
branch in `autoResumeDecision` is reachable on the automatic path.

---

## F5 (Medium) — Carry-over observation is incomplete and off by one

**File/symbol:** `src/farmbench/engine/observe.ts#carryoverObservation`
(~lines 5208–5250).

**Observed:** `probes/probe-orientation-conditions.seed1.out` —
`carryoverHasResumeConditions: false`. `probes/probe-night-bounds.seed1.out` —
at `pausedDays = 5`, `machineHoldRemainingDays` is `0` while the machine is
still bound; release happens at age 6.

**Fix:** add `resumeConditions: order.resumeConditions` and a
`machineReleased: isStale(order, ...)` (or `machineHoldRemainingDays:
Math.max(0, MACHINE_HOLD_DAYS + 1 - age)`) to the carrier observation, plus
`daysUntilOverdueCancel: Math.max(0, OVERDUE_AUTO_CANCEL_DAYS - overdueDays + 1)`.

---

## F6 (Medium) — Overdue cancel is one day later than paused TTL

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue`
(~line 570) uses `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` while
`#isPastAutoCancelThreshold` uses `>=`.

**Observed:** `probes/probe-night-bounds.seed1.out` — at overdue day 21 the order
is still `queued` (priority 7); at overdue day 22 it is `cancelled`. The paused
path cancels at exactly 21.

**Fix:** either use `>= OVERDUE_AUTO_CANCEL_DAYS` in `overdueCancelDue` to match
the doc ("cancel at `OVERDUE_AUTO_CANCEL_DAYS` days") or update
`lat.md/scheduler.md#Carry-over and resume` to say "after 21 overdue days".

---

## F7 (Low) — Decision order differs from the documented one

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
checks the `workWindow` hold before `!context.windowOpen` (cancel), while
`lat.md/scheduler.md#Carry-over and resume` lists "past-cap or closed window
cancels" first. A paused order past its due day in a smoke window reports
`hold` instead of `cancel`.

**Fix:** move the `!context.windowOpen` cancel check above the work-window hold
(or correct the doc).

---

## F8 (Low) — `set_resume_conditions` accepts non-paused orders and advertises a noisy schema

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
→ `set_resume_conditions` handler (no `isPaused(order)` guard); provider schema
built from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
(advertises `soilTempC`, `maxRatio`, `tempC`, etc. and does not name
`smoke_index_max`/`lightning_clear`).

**Fix:** reject non-paused orders with `VALIDATION_ERROR` and declare a
hand-written closed `inputSchema` with the six condition keys and
`action: clear`.

---

## F9 (Low) — Unmet resume gate is labelled `FIELD_NOT_TRAFFICABLE`

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
(~line 748) returns `code: 'FIELD_NOT_TRAFFICABLE'` for unmet gates.

**Observed:** `probes/probe-orientation-conditions.seed1.out` — `gateDecision`
holds with `decisionCode: "FIELD_NOT_TRAFFICABLE"` and reason
`"resume conditions are not met"`.

**Fix:** add a `RESUME_CONDITIONS_UNMET` code (or reuse an existing gate code)
so an agent does not respond with `advance_one_day` as a trafficability fix.

---

## F10 (Low) — No year-scale reference scenario for carry-over

**File/symbol:** `docs/reference/scripted-year-baseline.json` contains 12
`mechanicScenarios`; none pauses or overdues an order
(`reference-artifact`, verified by inspection).

**Fix:** add a `mechanicScenarios` entry that pauses a seeded order, advances
past the 21-day cap and records the resulting status/notice; assert the bounded
resume/cancel rules in a golden replay so the 365-day season has observable
evidence rather than source-only reasoning.
