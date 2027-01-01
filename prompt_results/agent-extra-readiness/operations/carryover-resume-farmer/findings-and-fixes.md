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

---

## Implementation status

Implemented on 2026-12-31 in `/workspace/farmer-bench`. Every finding below is
**Implemented and verified** unless marked Blocked.

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs`; new `src/farmbench/engine/scheduler/observed-conditions.ts#observedConditionsForOrder` (re-exported by `scheduler/index.ts`) | Probe `probes/probe-repair-bypass.postfix.out` shows the over-cap order is `cancelled`; test `repair completion re-validates and cancels an over-cap paused order`; positive test `repair completion still resumes a healthy under-cap operator pause` |
| F2 | High | Implemented and verified | `carry-over.ts#RESUME_CANCELLATION_FEE_CENTS`, `#postResumeCancellationFee`, `#autoResumeDecision`, `#applyResumeCancel`, `#ResumeTelemetry`,`#recordResumeCancel`; `scheduler/index.ts` Night stale + overdue cancels; `validity/exploits.ts#runExploitBotSuite`; `state/invariants-extra.ts` | Probe `probes/probe-night-bounds.postfix.out` (`ledgerPostingsBeforeCancel: 1`, `ledgerPostingsAfterCancel: 2`); test `the night pass settles the published cancellation fee on stale and overdue cancels` |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`pause_work_order` reads `paused_kind`/`pausedKindForReason`); `carry-over.ts#isPausedKind` has live callers | Probe `probes/probe-orientation-conditions.postfix.out`: `"pausedStatus": "paused_weather"` for reason `"storm warning"` |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` Night `autoResumePlan` context adds `workWindow: workWindowGateForDispatch(...)` | Test `the night resume plan honours the cached work-window gate` (lightning seam keeps a weather pause paused) |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts#carryoverObservation` / `CarryoverObservation` adds `resumeConditions`, `machineReleased`, `daysUntilOverdueCancel`; `machineHoldRemainingDays = MACHINE_HOLD_DAYS + 1 - age` | Probe `probe-orientation-conditions.postfix.out`: `carryoverHasResumeConditions: true`; test `carry-over observation exposes gates, hold countdown and overdue deadline` |
| F6 | Medium | Implemented and verified | `carry-over.ts#overdueCancelDue` now uses `>= OVERDUE_AUTO_CANCEL_DAYS` | Probe `probe-night-bounds.postfix.out`: day 22 (`overdueDays: 21`) status `cancelled`; `queue-discipline` overdue horizon test |
| F7 | Low | Implemented and verified | `carry-over.ts#autoResumeDecision`: `!context.windowOpen` cancel moved above the cached `workWindow` hold | Test `a closed window cancels before a work-window hold` |
| F8 | Low | Implemented and verified | `scheduler.ts` `set_resume_conditions`: `isPaused` guard; closed hand-written `inputSchema` naming the six gate keys and `action: clear` | Test `set_resume_conditions rejects non-paused orders and advertises a closed schema` |
| F9 | Low | Implemented and verified | `carry-over.ts#autoResumeDecision` returns `code: 'RESUME_CONDITIONS_UNMET'`; `tools/tool-codes.ts` registers the code | Probe `probe-orientation-conditions.postfix.out`: `decisionCode: "RESUME_CONDITIONS_UNMET"`; updated test expectations |
| F10 | Low | Implemented and verified (bounded); reference artifact regeneration intentionally not run | `tests/unit/engine/paused-order-carryover.test.ts` (`carry-over gates enforced at every seam`) | Seed-1 scheduler ticks assert paused TTL/stale cancel/overdue cancel/work-window hold. `docs/reference/scripted-year-baseline.json` was **not** regenerated (task constraint); see comparability note below |
| extra | — | Implemented and verified | `carry-over.ts#ResumeTelemetry` adds `cancelCount`, `stalePausedCancels`; `state/invariants-extra.ts` validates them | Night-cancel test asserts both counters; `recordResumeCancel` unit assertions |

### Intentional behavior changes

- Auto-cancelling a paused or overdue order now **posts** a real settlement
  (`RESUME_CANCELLATION_FEE_CENTS = 5_000`, debited to `losses` / credited to
  `cash`) and reconciles `finance.cashCents` to the ledger. State hashes and
  cash balances on runs that auto-cancel orders therefore change.
- An unmet resume gate now holds with the branchable `RESUME_CONDITIONS_UNMET`
  code; `FIELD_NOT_TRAFFICABLE` remains for real trafficability holds and the
  plow-obligation hold.
- Overdue auto-cancel fires at exactly `OVERDUE_AUTO_CANCEL_DAYS` (21) overdue
  days, matching the paused comparator and the published doc.
- Repair completion no longer resumes blindly: it re-validates through
  `autoResumeDecision` and may now cancel or hold a repaired order.

### Reference / golden artifact comparability

- `docs/reference/scripted-year-baseline.json` was not regenerated. Its
  `mechanicScenarios` list still has 13 entries, none of which pauses or
  overdues an order; the carry-over rules are covered by the new seed-1
  regression tests and probes instead. Regenerating the baseline
  (`bun run reference:year`) would add no carry-over coverage and is outside
  the allowed verification commands for this task.
- `src/farmbench/api-manifest.json` and `docs/reference/tools/*.json` may be
  stale for the new exported symbols (`RESUME_CANCELLATION_FEE_CENTS`,
  `postResumeCancellationFee`, `recordResumeCancel`) and the new
  `set_resume_conditions` input schema; `bun run api:manifest` /
  `bun run docs:tools` were intentionally not run per task constraints.
