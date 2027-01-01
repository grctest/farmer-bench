# Findings and fixes

Severity-ranked for the paused-TTL / overdue-bump lens. Each finding cites a
file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe.

| # | Severity | Finding | Evidence class |
|---|---|---|---|
| F1 | **High** | Repair-completion resume bypasses `autoResumeDecision` | runtime-probed (seeded tick) + source-verified |
| F2 | **High** | Field-work orders are created undated; overdue bump/cancel unreachable | runtime-probed (dispatcher) + source-verified |
| F3 | Medium | `get_night_resume_plan` uses the manual context and reports operator pauses as resumable | runtime-probed (dispatcher) |
| F4 | Medium | `pause_work_order` hardcodes `'operator'`; `pausedKindForReason`/`isPausedKind` have no live caller | runtime-probed (dispatcher) + source-verified |
| F5 | Medium | Night stale-cancel reimplements the TTL comparator instead of `isPastAutoCancelThreshold` | source-verified + runtime-probed (seeded tick) |
| F6 | Medium | Overdue auto-cancel fires at 22 overdue days, not the documented 21 | runtime-probed (seeded tick) + reference-artifact |
| F7 | Medium | No settlement on TTL/overdue cancel; `sunkCostCents` is always 0 | runtime-probed (seeded tick) + source-verified |
| F8 | Medium | Night auto-resume omits the cached work-window gate | runtime-probed (seeded tick) + source-verified |
| F9 | Low | Paused/overdue counters are split across views; no countdown to cancel | runtime-probed (dispatcher) |
| F10 | Low | `set_resume_conditions` accepts non-paused orders and advertises a partial schema | runtime-probed (dispatcher) + source-verified |
| F11 | Low | Unmet resume gate is labelled `FIELD_NOT_TRAFFICABLE` | runtime-probed (dispatcher) |
| F12 | Low | No 365-day reference scenario exercises pause TTL or overdue bump | reference-artifact |

---

## F1 (High) — Repair-completion resume bypasses `autoResumeDecision`

**Files/symbols:**
- `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (~1122–1180)
  calls `resumeWorkOrder(order, order.operatorId, clock.ticks)` with no decision.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (~277) calls
  `completeReadyRepairs`.
- `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`, ~303,
  ~386) persists `repairResumeWorkOrderIds`.
- `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` (1253–1265)
  captures every `paused_operator` order bound to the machine.

**Live-caller chain:** `repair_machine` tool → `pausedWorkOrderIdsForMachine` →
machine `repairResumeWorkOrderIds` → `createMachinerySystem` tick →
`completeReadyRepairs` → `resumeWorkOrder` (no `autoResumeDecision`).

**Observed:** `probes/probe-repair-resume-and-settlement.seed1.out`:
`autoResumeDecision` for a day-30 order paused on day 1 returns
`cancel` ("paused 29 days, past the 21-day cap"), yet after the machinery tick
the order is `active`. An in-TTL order with an unmet gate (`decision: hold
FIELD_NOT_TRAFFICABLE`) is likewise `active`.

**Fix:** in `completeReadyRepairs`, evaluate the shared decision for each id
before resuming:

```ts
const decision = autoResumeDecision(order, {
  currentDay: clock.day,
  currentTick: clock.ticks,
  currentYearIndex: clock.yearIndex,
  field,
  windowOpen: resumeWindowOpen(order, clock.day, clock.yearIndex),
  operatorAvailable: operatorCanResumeRepair(state, order.operatorId!),
  observed: observedConditionsForOrder(state, order, clock, seed),
  workWindow: workWindowGate(state, 'outdoor'),
});
if (decision.action === 'resume') { /* resumeWorkOrder */ }
else if (decision.action === 'cancel') { /* applyResumeCancel */ }
```

Also narrow `pausedWorkOrderIdsForMachine` to `pausedReason === 'machine
breakdown'` so an unrelated repair cannot lift a deliberate operator pause.

---

## F2 (High) — Field-work orders are created undated; overdue bump/cancel unreachable

**Files/symbols:**
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  (~1311–1337) calls `createWorkOrder` without `dueDay`.
- `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (line 662)
  defaults `dueDay: input.dueDay ?? null`.
- `src/farmbench/engine/scheduler/carry-over.ts#overdueDays` (lines ~540–568)
  returns 0 when `dueDay === null`; `#isOverdue` is false.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (Night bump
  ~2408–2455) therefore never sees a dated field order.
- Only dated creators in `src/`: `engine/herd-work.ts` (~342–350) and
  `engine/custom-job-market.ts` (~271).

**Observed:** `probes/probe-dispatcher-resume-loop.seed1.out` — the public
`start_work_order` + `activate_work_order` order has `dueDay: null`.
Consequently the stage-4/5 behaviour is only reachable through herd-work or
custom-job orders, not the plant/harvest/haul work that dominates a farm year.

**Fix:** persist a real due day on field-work orders. In
`createOperationWorkOrder`, derive it from the operation's agronomic window
(e.g. `plantingWindowsForCrop(cropId)?.finalPlantingRunDay` for plant orders,
`plantingWindowDeadlines` / harvest window for harvest) and accept an optional
`dueDay`/`due_day` input in `start_work_order` / `plant_field` / `harvest_field`.
`scheduler/index.ts` already anchors `dueYearIndex` the first Night it sees a
dated order overdue.

---

## F3 (Medium) — `get_night_resume_plan` uses the manual context

**Files/symbols:**
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` →
  `get_night_resume_plan` (~1486–1535) calls `autoResumePlan(...,
  resumeContextFor(...))`.
- `src/farmbench/tools/registry/scheduler.ts#resumeContextFor` (~1556–1578)
  sets `allowOperatorResume: true` and `operatorAvailable: true`.
- The real Night pass in
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~2483–2505)
  builds its own context without `allowOperatorResume`.

**Observed:** `probes/probe-night-plan.seed1.out` — after clearing the gate,
`get_night_resume_plan` returns `plannedResumes: 1` and `decision: { action:
"resume" }` for a `paused_operator` order, while the actual Night pass holds
operator pauses.

**Fix:** export one shared `nightResumeContextFor(state, order, clock, seed)`
that resolves operator availability with `availableOperatorIds`, sets
`allowOperatorResume: false`, and includes `workWindow`, then use it in both
`createSchedulerSystem` and `get_night_resume_plan`.

---

## F4 (Medium) — `pause_work_order` ignores the pause-kind mapping

**Files/symbols:**
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` →
  `pause_work_order` (~462–505) passes the literal `'operator'`.
- `src/farmbench/engine/scheduler/carry-over.ts#pausedKindForReason` (326–341)
  and `#isPausedKind` (315–323) have zero `src/` callers (only
  `tests/unit/w3-power.test.ts`).

**Observed:** `probes/probe-dispatcher-resume-loop.seed1.out` —
`pause_work_order { reason: "storm warning" }` returns status
`paused_operator`.

**Fix:** in `pause_work_order`, accept an optional `kind` validated with
`isPausedKind`, defaulting to `pausedKindForReason(reason)`, and pass it to
`pauseWorkOrder`. Add `kind` to the hand-written input schema.

---

## F5 (Medium) — Night stale-cancel does not use the documented single comparator

**Files/symbols:**
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~2371–2377)
  uses `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline.
- `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold`
  (119–121) is called only by `autoResumeDecision` and
  `src/farmbench/engine/automation.ts` (~635).

**Observed:** source-verified; `probes/probe-paused-ttl-and-bump.seed1.out`
confirms the behaviour currently agrees at age 20/21, but the doc claim in
`lat.md/scheduler.md#Carry-over and resume` ("single comparator shared by the
night stale-cancel path and `autoResumeDecision`") is false.

**Fix:** replace the inline check with
`isPastAutoCancelThreshold(pausedDays(carried, completedClock.day, completedClock.yearIndex))`
(keeping the `pausedDay !== null` guard).

---

## F6 (Medium) — Overdue auto-cancel is one day later than the doc

**Files/symbols:**
- `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` (570–579)
  uses `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS`.
- `tests/unit/engine/queue-discipline.test.ts` (~335–336) pins false at
  `10 + 21` and true at `10 + 22`.
- `lat.md/scheduler.md#Carry-over and resume` (line 69) says "cancel at
  `OVERDUE_AUTO_CANCEL_DAYS` days".

**Observed:** `probes/probe-paused-ttl-and-bump.seed1.out` — at overdue day 21
the order is still `queued`; at overdue day 22 it is `cancelled`.

**Fix:** choose one contract. To match the paused path and the doc, change
`>` to `>=` in `overdueCancelDue` and update the committed test; alternatively
reword the doc to "after `OVERDUE_AUTO_CANCEL_DAYS` full overdue days".

---

## F7 (Medium) — Auto-cancel posts no settlement

**Files/symbols:**
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` returns
  `sunkCostCents: 0` in both cancel branches (~681, ~717).
- `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` (~768–805)
  only posts a ledger row when `cost > 0`.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~2377 and
  ~2425) uses `cancelWorkOrder` directly, never `applyResumeCancel`.
- `src/farmbench/validity/exploits.ts` `stale_pause` (242–244) expects
  "auto-cancelled with sunk cost", while line 405 supplies a hardcoded
  `{ sunkCostCents: 80_000 }` claim.

**Observed:** `probes/probe-repair-resume-and-settlement.seed1.out` —
ledger postings before/after both TTL and overdue cancels are unchanged
(1 → 1).

**Fix:** either publish and compute a real cancellation fee (a published
constant or an order-derived loss) in `autoResumeDecision` and route the Night
cancels through `applyResumeCancel`, or delete the `sunkCostCents` field, the
ledger branch and the validity expectation so the contract is "status-only
cancel". If fixed, make `exploits.ts` read the posted ledger delta instead of
hardcoding 80,000.

---

## F8 (Medium) — Night auto-resume omits the work-window gate

**Files/symbols:**
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~2483–2505)
  builds the `autoResumePlan` context without `workWindow`.
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (~700–725)
  only applies the `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` / `TRAFFICABILITY`
  hold when `context.workWindow !== undefined`.

**Observed:** `probes/probe-night-workwindow.seed1.out` — `workWindowGate`
returns `SMOKE_RESTRICTED` with `restartDelayHours: 4`, yet the `paused_weather`
order is `active` after the Night tick.

**Fix:** add `workWindow: workWindowGateForOrder(working, order.operation,
field?.trafficable ?? false)` to the Night `autoResumePlan` callback.

---

## F9 (Low) — Paused/overdue counters are split across views

**Files/symbols:**
- `src/farmbench/engine/observe.ts#carryoverObservation` (5206–5245) omits
  `resumeConditions` and any `daysUntil*Cancel`.
- `src/farmbench/engine/observe-views.ts#buildObservationContext` (7338–7420)
  emits `pausedDay`/`pausedYearIndex`/`resumeConditions` but not `pausedDays`
  or `overdueDays`.
- `src/farmbench/tools/registry/scheduler.ts` `get_work_order_resume`
  (1181–1254) returns only `autoCancelPausedDays`.

**Observed:** `probes/probe-dispatcher-resume-loop.seed1.out` field checks:
`carryover hasResumeConditions: false`, `hasDaysUntilCancel: false`;
`observation workOrders hasPausedDays: false, hasOverdueDays: false`.

**Fix:** include `resumeConditions` and
`daysUntilPausedCancel = Math.max(0, AUTO_CANCEL_PAUSED_DAYS - pausedDays)` in
`carryoverObservation`; add `pausedDays` and `overdueDays` to the work-order
observation row; add `daysUntilCancel` / `pausedDays` to the
`get_work_order_resume` response.

---

## F10 (Low) — `set_resume_conditions` accepts non-paused orders and a partial schema

**Files/symbols:**
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` →
  `set_resume_conditions` (1255–1313) has no `isPaused` guard.
- Its description lists four gates, while
  `src/farmbench/engine/scheduler/carry-over.ts#RESUME_CONDITION_KEYS` (169–176)
  has six; the provider schema comes from the fallback key table.

**Observed:** `probes/probe-dispatcher-resume-loop.seed1.out` —
`set_resume_conditions` on the active order returns `OK` and stores
`resumeConditions`.

**Fix:** return `VALIDATION_ERROR` for non-paused orders, hand-write the closed
six-key schema (`min_soil_temp`, `max_soil_moisture`, `wind_below`,
`no_rain_next_ticks`, `smoke_index_max`, `lightning_clear` + `action: clear`),
and align the description.

---

## F11 (Low) — Unmet resume gates are labelled `FIELD_NOT_TRAFFICABLE`

**Files/symbols:**
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
  (~745–760) returns `code: 'FIELD_NOT_TRAFFICABLE'` for missing or unmet
  conditions.

**Observed:** `probes/probe-dispatcher-resume-loop.seed1.out` `gateRead`
(`decisionCode: FIELD_NOT_TRAFFICABLE`) and
`probes/probe-night-plan.seed1.out` `plan[0].decision.code`.

**Fix:** add a `RESUME_CONDITIONS_UNMET` result code (register in
`src/farmbench/tools/tool-codes.ts`) and return it, or reuse
`WORK_ORDER_PAUSED`, so the enabling hint points to the gate rather than to
trafficability.

---

## F12 (Low) — No 365-day reference scenario exercises pause TTL or overdue bump

**Files/symbols:**
- `docs/reference/scripted-year-baseline.json` — 12 `mechanicScenarios`; none
  pauses, overdues or cancels a work order.
- `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SCENARIOS` is the list that
  feeds it.

**Evidence:** `reference-artifact` (JSON scan) plus the Stage 8 note.

**Fix:** add a `paused_ttl_overdue_bump` mechanic scenario that creates a dated
order, lets it go overdue across the 21-day horizon and pauses another through
the 21-day TTL, asserting the bounded priority and terminal state in a golden
replay. This puts the narrow lens on the published year anchor.


---

## Implementation status

Re-verified against the tree after implementation. The paused-TTL/overdue-bump
slice is now fully enforced across every live seam; the only blocked item is
the published-year artifact refresh, which is explicitly out of scope for this
environment (no reference/golden regeneration).

| # | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `engine/machinery-system.ts#completeReadyRepairs` (re-validates through `autoResumeDecision`, routes `cancel` through `applyResumeCancel`, holds otherwise); `engine/machinery.ts#pausedWorkOrderIdsForMachine` (captures only `pausedReason === 'machine breakdown'`) | `tests/unit/engine/paused-order-carryover.test.ts` → "repair completion re-validates and cancels an over-cap paused order", "repair completion still resumes a healthy under-cap operator pause", "repair capture only persists machine-breakdown pauses"; `probes/probe-repair-resume-and-settlement.seed1.ts` now reports `statusAfterRepairTick: "cancelled"` and `paused_operator` for the gate case |
| F2 | High | Implemented and verified | `tools/registry-work-orders.ts#createOperationWorkOrder` (`dueDay`/`due_day`, optional); `tools/registry-work-order-planting.ts` (planting window due day on whole-field and zoned paths); `tools/registry-work-order-harvest.ts` (`harvestDueDayForCrop`, whole-field and zoned paths); `tools/registry/field-work.ts` (`plant_field`/`harvest_field` schemas expose `dueDay`/`due_day`) | `tests/unit/engine/paused-order-carryover.test.ts` → "field-work tools accept a due day so the overdue path is reachable"; Night pass bump/cancel consumers already covered by `queue-discipline.test.ts` |
| F3 | Medium | Implemented and verified | `engine/scheduler/index.ts#nightResumeContextFor` (single shared context, `allowOperatorResume` absent/false, roster availability, cached work window); Night pass and `tools/registry/scheduler.ts#get_night_resume_plan` both call it | `tests/unit/engine/paused-order-carryover.test.ts` → "get_night_resume_plan reports an operator pause as held, matching the Night pass"; `probes/probe-night-plan.seed1.ts` no longer reports an operator pause as resumable |
| F4 | Medium | Implemented and verified | `tools/registry/scheduler.ts#pause_work_order` reads `paused_kind` via `isPausedKind`, defaults to `pausedKindForReason(reason)`; schema publishes the enum | `tests/unit/engine/work-windows.test.ts` → "pause_work_order honours an explicit paused_kind argument"; `probes/probe-dispatcher-resume-loop.seed1.ts` now creates `paused_weather` for "storm warning" |
| F5 | Medium | Implemented and verified | `engine/scheduler/index.ts` Night stale-cancel now calls `isPastAutoCancelThreshold(pausedDays(...))` (single comparator) | `tests/unit/engine/queue-discipline.test.ts` → "the nightly pass cancels over-age pauses and releases stale machines"; `probes/probe-paused-ttl-and-bump.seed1.ts` |
| F6 | Medium | Implemented and verified | `engine/scheduler/carry-over.ts#overdueCancelDue` compares `>= OVERDUE_AUTO_CANCEL_DAYS`; committed test updated to match | `tests/unit/engine/queue-discipline.test.ts` → "overdue horizon helpers measure days past due and the cancel line" |
| F7 | Medium | Implemented and verified | `engine/scheduler/carry-over.ts` publishes `RESUME_CANCELLATION_FEE_CENTS`, `resumeCancelSunkCostCents`, `postResumeCancellationFee`; `autoResumeDecision` returns the priced `sunkCostCents`; Night pass settles through `postResumeCancellationFee`; `validity/exploits.ts` reads the published fee constant | `probes/probe-repair-resume-and-settlement.seed1.ts` now shows ledger 1→3 (TTL) and 1→2 (overdue); `tests/unit/engine/paused-order-carryover.test.ts` → "the night pass settles the published cancellation fee on stale and overdue cancels" |
| F8 | Medium | Implemented and verified | `engine/scheduler/index.ts` Night `autoResumePlan` context now includes `workWindow: workWindowGateForDispatch(...)` via the shared Night context | `tests/unit/engine/paused-order-carryover.test.ts` → "the night resume plan honours the cached work-window gate"; `probes/probe-night-workwindow.seed1.ts` leaves the order `paused_weather` |
| F9 | Low | Implemented and verified | `engine/observe.ts#carryoverObservation` adds `resumeConditions` and `daysUntilPausedCancel`; `engine/observe-views.ts` work-order rows publish `pausedDays`/`overdueDays`; `tools/registry/scheduler.ts#get_work_order_resume` returns `pausedDays`, `daysUntilPausedCancel`, `overdueDays` | `tests/unit/engine/paused-order-carryover.test.ts` → "carry-over observation exposes gates, hold countdown and overdue deadline", "work-order observation rows publish paused/overdue day counters"; `probes/probe-dispatcher-resume-loop.seed1.ts` shows the new fields |
| F10 | Low | Implemented and verified | `tools/registry/scheduler.ts#set_resume_conditions` rejects non-paused orders with `VALIDATION_ERROR` and advertises the closed six-key schema | `tests/unit/engine/paused-order-carryover.test.ts` → "set_resume_conditions rejects non-paused orders and advertises a closed schema" |
| F11 | Low | Implemented and verified | `engine/scheduler/carry-over.ts#autoResumeDecision` returns `RESUME_CONDITIONS_UNMET` for missing/unmet gates; registered in `tools/tool-codes.ts` | `tests/unit/engine/paused-order-carryover.test.ts` → "resume conditions are a closed set and gate the decision"; probes now report `RESUME_CONDITIONS_UNMET` |
| F12 | Low | **Blocked** | Reference scenario would be added to `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS`; `docs/reference/scripted-year-baseline.json` is sealed (`artifactHash`) and its `mechanicScenarios` list is checked element-by-element by `scripts/check-reference-year.ts` | Adding a scenario without regenerating the sealed artifact makes `reference:check` fail ("missing scenario artifact"); regeneration (`bun run reference:year`) is explicitly excluded from this task and the 365-day run is environment-limited (>900 s timeout recorded in stage 8). The exact day-boundary evidence for the same contract is enforced by `tests/unit/engine/paused-order-carryover.test.ts` and the seed-1 scheduler probes. |

### Additional stage-2 seams closed

- `engine/scheduler/index.ts` machine-breakdown / unavailable-machine pause now
  emits a `WORK_ORDER_PAUSED` notice with an enabling tool instead of a silent
  `continue`.
- A restored legacy paused order without a `pausedDay` stamp is anchored to the
  current Night before the TTL comparison, so it can no longer sit paused
  forever.
