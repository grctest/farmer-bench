# Findings and fixes — paused TTL and overdue bump

**Verdict: READY-WITH-GAPS.** The bounded behavior is live and persisted: paused orders cancel
at 21 days, overdue priority rises by at most 7 one-per-night bumps, and the overdue horizon
terminates stalled work. The agent can observe every counter. The remaining defects are
*authority drift* — several paths re-implement or bypass the documented single decision
function, and two boundaries/precedences disagree with the prose.

All findings are **source-verified**. No tests, dispatcher probes or live model calls were run;
runtime behavior was not re-probed. Every finding cites a file/symbol pair with its live-caller
chain (including the caller).

## F2 [Medium] Generic resume helpers bypass `autoResumeDecision`

- **Where:** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  (`:1064-1067`) resumes `paused_weather`/`paused_operator` with `resumeWorkOrder` directly;
  `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (`:1049-1097`, caller
  `createMachinerySystem :269`) resumes recorded ids with `resumeWorkOrder` directly.
- **Live-caller chains:**
  - `activateOperationWorkOrder ← registry-work-orders.ts#maybeActivateCropWorkOrder (:2718)`,
    `registry-work-order-zones.ts (:390,:457,:479)`,
    `tools/registry/scheduler.ts#verify (:877)`, `registry/logistics.ts (:743,:1186)`.
    The agent-facing `activate_work_order` tool (`registry/scheduler.ts:388-450`) *does* call
    `autoResumeDecision` first (`:403-441`), so the public tool is safe; the helper is not.
  - `completeReadyRepairs ← machinery-system.ts#createMachinerySystem (:269)`; it checks
    only operator availability and field trafficability (`:1084-1095`), not
    `resumeWindowOpen`, `resumeConditionsMet`, the work-window gate, or
    `operatorQualifiedForOperation`.
- **Why:** `lat.md/scheduler.md#Carry-over and resume` calls `autoResumeDecision` the
  re-validation state machine and says resume paths re-validate at the scheduler tick. A
  helper-driven resume can reactivate a paused order without TTL/window/gate re-checks, and the
  activation helper even omits `paused_zone_blocked` from its resume branch.
- **Exact fix:** in `activateOperationWorkOrder`, call `autoResumeDecision` for all three
  paused statuses (including `paused_zone_blocked`) with an engine-derived context before
  `resumeWorkOrder`, or make the helper refuse paused orders so resume is owned by the guarded
  tools. In `completeReadyRepairs`, call `autoResumeDecision` (or delegate to
  `scheduler/index.ts#applyResumeDecisionPlan`) instead of `resumeWorkOrder`.
- **Evidence:** source-verified, live-caller chains above.

## F3 [Medium] Overdue horizon cancels a day later than the documented bound

- **Where:** `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` (`:550-559`) uses
  `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` (`:557`), while
  `#isPastAutoCancelThreshold` (`:99-101`) uses `>= AUTO_CANCEL_PAUSED_DAYS`. Both constants
  are 21 (`:90`, `:108`).
- **Live-caller chain:** `overdueCancelDue ← scheduler/index.ts#createSchedulerSystem (:2402)`
  → `cancelWorkOrder('overdue_window_closed')` (`:2408`). Pause comparator chain:
  `isPastAutoCancelThreshold ← autoResumeDecision (:655)` and
  `engine/automation.ts#runNightAutomations (:614)`.
- **Why:** `lat.md/scheduler.md:69` says overdue orders "cancel at
  `OVERDUE_AUTO_CANCEL_DAYS` days" and `:71` says the 21-day threshold is shared. In code the
  overdue order survives through day 21 past due and cancels on day 22, while a paused order
  cancels on exactly day 21. An agent reading one rule cannot predict both.
- **Exact fix:** change `carry-over.ts:557` to `>= OVERDUE_AUTO_CANCEL_DAYS` (ideally via a
  shared comparator) and update `lat.md/scheduler.md:69` to state the exact boundary; or keep
  `>` and rewrite the prose to "one day past the 21-day horizon".
- **Evidence:** source-verified; arithmetic from `overdueDays (:529)` and
  `work-orders.ts#isOverdue (:1624)`.

## F1 [Medium] Night stale-cancel path does not use the documented shared comparator

- **Where:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (`:2354-2360`)
  compares `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline, never calling
  `carry-over.ts#isPastAutoCancelThreshold`.
- **Live-caller chain of the helper:** `isPastAutoCancelThreshold ← autoResumeDecision
  (carry-over.ts:655)` and `engine/automation.ts#runNightAutomations (:614)`; the Night
  stale-cancel caller is `scheduler/index.ts:2357` (inline).
- **Why:** `lat.md/scheduler.md:71` states it is "the single comparator shared by the night
  stale-cancel path and `autoResumeDecision`, so a pause of exactly 21 days always cancels and
  the read/mutate paths cannot disagree by a day." That guarantee is not enforced: both paths
  happen to use `>=` today, so no current off-by-one, but editing the helper would silently
  change only the resume/automation paths.
- **Exact fix:** replace `scheduler/index.ts:2357-2358` with
  `isPastAutoCancelThreshold(pausedDays(carried, completedClock.day, completedClock.yearIndex))`;
  correct `lat.md/scheduler.md:71` to the actual caller set.
- **Evidence:** source-verified, live-caller chain above.

## F4 [Low] `isPausableCancelKind` is vacuous and the kind-parity doc is false

- **Where:** `carry-over.ts#isPausableCancelKind` (`:350-357`) returns `true` for all four
  values of `PausableCancelKind`; caller `autoResumeDecision (:652-656)`. The Night path
  ignores both `#cancelParityKindForOrder` and this helper.
- **Why:** `lat.md/scheduler.md:74` says cancelled-order kind "comes only from
  `cancelParityKindForOrder` with a single 21-day threshold shared by the night path and the
  resume check". The kind gate constrains nothing and the Night path does not share it.
- **Exact fix:** either remove the kind gate and the doc sentence, or give `PausableCancelKind`
  real semantics (e.g., only pausable operations cancel) and route the Night path through
  `cancelParityKindForOrder`.
- **Evidence:** source-verified; caller `autoResumeDecision (:655)`.

## F5 [Low] `autoResumeDecision` precedence contradicts the documented order

- **Where:** `carry-over.ts#autoResumeDecision`: work-window hold (`:671-691`) is checked
  before the closed-window cancel (`:692-699`).
- **Live-caller chain:** `autoResumeDecision ← applyResumeDecisionPlan
  (scheduler/index.ts:2224 via autoResumePlan :2466)`, `resumeWeatherPausedOrders (:1831,:1933)`,
  `registry/scheduler.ts#activate_work_order (:407)`, `#resume_work_order (:1388)`,
  `#get_work_order_resume (:1225)`.
- **Why:** `lat.md/scheduler.md:72` lists "past-cap or closed window cancels, operator pauses
  hold, smoke/lightning/trafficability hold". With an active smoke/lightning/trafficability
  hold and a closed window, the code holds instead of cancelling, so the order persists (still
  bounded by the 21-day TTL) rather than terminating at window close.
- **Exact fix:** move the `!context.windowOpen` cancel block above the `workWindow` hold block,
  or update `lat.md/scheduler.md:72` to the code's actual precedence.
- **Evidence:** source-verified, live-caller chain above.

## F6 [Low] Overdue-horizon cancel bypasses the priced/notice cancel path

- **Where:** `scheduler/index.ts#createSchedulerSystem` (`:2408`) calls `cancelWorkOrder`
  directly; the shared path is `carry-over.ts#applyResumeCancel` (`:750-796`), used by
  `applyResumeDecisionPlan (:2224)` and `registry/scheduler.ts (:413,:1394)`.
- **Why:** the horizon cancel emits `OVERDUE_ORDER` while the shared path emits
  `WEATHER_WINDOW_CLOSED` and books sunk cost. Today every built-in cancel decision passes
  `sunkCostCents: 0` (`carry-over.ts:662,:697`), so there is no ledger divergence — only
  notice-code/parity drift.
- **Exact fix:** route the horizon cancel through `applyResumeCancel` (or a single
  `cancelWorkOrderForReason` helper) if one cancel authority is intended; otherwise document
  the differing notice code.
- **Evidence:** source-verified; live caller `scheduler/index.ts:2408`.

## F7 [Low] `pausedKindForReason` / `isPausedKind` are uncalled, unpublished exports

- **Where:** `carry-over.ts#pausedKindForReason` (`:306-315`), `#isPausedKind` (`:295-300`).
- **Why:** grep over `src/farmbench/**` finds no live caller and no export in
  `public/engine.ts` / `public/engine-operations.ts`; `lat.md` never names them. Every pause
  writer passes the kind literally. The prompt treats a published helper with no caller as a
  defect.
- **Exact fix:** delete both, or call `pausedKindForReason` from
  `registry/scheduler.ts#pause_work_order (:487)` and the machinery recovery paths so reason
  classification has one authority.
- **Evidence:** source-verified (grep over `src/farmbench/**`).

## F8 [Info] Night resume-plan preview is not reachable in a standard agent season

- **Where:** `registry/scheduler.ts#get_night_resume_plan` (`:1481-1521`) is `phase: 'N'`
  (`:1484`).
- **Why:** `lat.md/simulation.md#Phase clock` gives Night zero interactive rounds, so the
  persona cannot call it during a 365-day run. The reachable equivalent is
  `get_work_order_resume` (phase `'*'`, `:1179`); the Night pass still applies the plan.
- **Exact fix:** widen the tool to M/A/E as an advisory preview, or document the phase-`'*'`
  equivalent in its description.
- **Evidence:** source-verified; caller would be the dispatcher tool surface, which has no
  Night round to dispatch it.

## Resolved since prior audit

These were findings in the prior report in this folder; they were re-checked against current
source and are resolved or downgraded:

- **Prior F3 (resume guards throw `TypeError` → `HARNESS_ERROR`): resolved at the agent tool
  boundary.** `registry/scheduler.ts#set_resume_conditions` (`:1284-1295`) wraps
  `setResumeConditions`/`parseResumeConditions` in `try/catch → VALIDATION_ERROR`;
  `#resume_work_order` checks `isPaused (:1338)` and `operatorId (:1358)` before
  `autoResumeDecision`; `#activate_work_order` checks paused state (`:403`) before delegating.
  The engine helpers still throw `TypeError`/`RangeError`, but no agent-reachable path now
  passes malformed input to them.
- **Prior F4 (no auto-cancel countdown in the observation): resolved.**
  `observe.ts#CarryoverObservation` (`:3623-3644`) and `#carryoverObservation` (`:3749-3784`)
  publish `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`,
  `autoCancelDays` and `windowOpen` into `Observation.carryover` (`:4023`, `:4370`).
  `get_work_orders` returns raw `pausedReason`/`pausedDay`/`pausedYearIndex`/`overdueBumps`,
  and the dashboard renders "auto-cancels in Nd".
- **Prior F6 (`overdueBumps` never resets): resolved as intentional design.**
  `work-orders.ts#WorkOrderState` (`:514-520`) explicitly documents a lifetime per-order
  budget; `reorderWorkOrder` leaving it untouched is now correct by design.
- **Prior F5 (overdue cancel skips sunk-cost booking): still present but downgraded to F6
  here**, because all built-in cancel decisions pass zero cost, so the observable effect is
  only the notice code.
- **Prior F1 (boundary disagreement) and F2 (Night TTL bypasses comparator): still open**
  and carried forward as F3 and F1 above with current line numbers.

## Verified working (no fix needed)

- **source-verified** every pause writer stamps day and year:
  `work-orders.ts#pauseWorkOrder (:811-834)` ← `machinery-system.ts#createMachinerySystem
  (:531-602)` and `registry/scheduler.ts#pause_work_order (:487)`; ageing uses absolute run
  days in `carry-over.ts#pausedDays (:366-385)`.
- **source-verified** the pause TTL cancels at exactly 21 paused days in the Night pass
  (`scheduler/index.ts#2354-2369`) and in `autoResumeDecision (carry-over.ts:654-664)`.
- **source-verified** the overdue bump is +1 per Night, stops at `OVERDUE_BUMP_CAP` = 7 and is
  persisted as `overdueBumps` (`scheduler/index.ts#2418-2424`, `observe.ts:3770-3772`).
- **source-verified** the overdue horizon cancels with a notice and anchors `dueYearIndex`
  across the year boundary (`scheduler/index.ts#2382-2416`).
- **source-verified** `resume_work_order` and the agent-facing `activate_work_order` both run
  `autoResumeDecision` before resuming (`registry/scheduler.ts:403-441`, `:1388-1473`), and a
  stale machine is rebound through `reassignStaleMachine` (`carry-over.ts:423-442` ←
  `scheduler/index.ts#1731-1764`).

## Runtime-probe status

No `--seed 1` dispatcher/script probe was executed, per the operator's no-tests constraint.
Every claim above rests on static file/symbol evidence and explicit live-caller chains;
runtime behavior was not re-probed.
