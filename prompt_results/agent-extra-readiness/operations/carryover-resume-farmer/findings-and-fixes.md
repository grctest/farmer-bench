# Findings and fixes — carry-over and resume farmer

**Verdict: NOT READY — the bounded resume/cancel loop is only partly live through the
public tool surface.** The engine-side gates (`resumeConditionsMet`, `autoResumeDecision`,
the 5-day machine hold, the 21-day pause cap and the overdue horizon) are real and settle
state on Night ticks. But (a) the only pause tool hardcodes an *operator* pause, which the
decision state machine explicitly refuses to auto-resume, and (b) a separate repair-completion
path resumes operator-paused orders without consulting the decision at all. The agent's core
workflow — "pause, set gates, wait for auto-resume" — therefore cannot be observed from the
public tool surface as documented.

Evidence labels used below:
- **source-verified** — read in this checkout; live-caller chain traced in `src/farmbench`.
- **committed-artifact** — test/doc file read (never executed in this audit).
- **runtime-probed** — none. Per operator instruction no tests, dispatcher probe or provider run
  were executed; all conclusions are static file/symbol evidence.
- **historical** — prior report in this folder, treated only as a lead.

No fixed-seed dispatcher probe was re-run; runtime behavior was not re-probed.

---

## F1 [High] `pause_work_order` can only create an operator pause, so agent-paused orders never auto-resume

- **Where:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`pause_work_order`,
  lines 457–497) calls `pauseWorkOrder(order, 'operator', reason, ...)` at line 487 with a
  **literal** `'operator'`. The reason string is passed through but never classified.
- **Dead helpers:** `src/farmbench/engine/scheduler/carry-over.ts#pausedKindForReason` (lines 306–315)
  and `#isPausedKind` (295–300) have **no production caller** anywhere in `src/farmbench`
  (grep-verified: only definition + barrels + tests). The source comment on `pausedKindForReason`
  says "Pause tools use this, never a literal", which is false in the current checkout.
- **Live caller chain:** provider → `pause_work_order` (registry/scheduler.ts:487) →
  `pauseWorkOrder` (work-orders.ts:811) → `status: 'paused_operator'` →
  `autoResumeDecision` (carry-over.ts:708–717) → `hold / WORK_ORDER_PAUSED` for every Night
  and dispatch check. The `pause_spray` alias (input-schema-fallbacks.ts:20) routes to the same
  tool, so spraying cannot produce a weather pause either.
- **Why it breaks the loop:** the audit persona pauses an order with a rain/weather reason, sets
  resume gates, and lets days pass. The order is an operator pause, and
  `autoResumeDecision` returns `hold` forever ("operator pauses are never resumed
  automatically"). Only engine-generated pauses (scheduler/index.ts:870–1056,
  machinery-system.ts:533–593) create `paused_weather`; the agent has no tool that does.
- **Fix:** in `registry/scheduler.ts#schedulerToolEntries` (pause entry, ~line 487) replace the
  literal with `pausedKindForReason(reason)` and validate an optional caller `kind` through
  `isPausedKind`; advertise `kind`/`paused_kind` in `input-schema-fallbacks.ts` for
  `pause_work_order`. Keep `pausedReason = reason` so the agent can see the classification.
- **Evidence:** source-verified (`carry-over.ts#pausedKindForReason` callers: none in `src/farmbench`).

## F2 [High] Repair completion auto-resumes paused orders without the resume decision or any gate

- **Where:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (lines 1049–1098)
  maps `machine.repairResumeWorkOrderIds` to `resumeWorkOrder(order, order.operatorId, clock.ticks)`
  at line 1097. Its only gates are `status === 'paused_operator'`, non-null machine/operator,
  `operatorCanResumeRepair` (lines 1026–1043) and `field.trafficable !== false`. It never calls
  `autoResumeDecision`, `resumeConditionsMet`, `resumeWindowOpen` or the work-window gate; it does
  not check the pause cap or `pausedReason`.
- **Live caller chain:** `createMachinerySystem#run` (machinery-system.ts:269, every tick) →
  `completeReadyRepairs` → `resumeWorkOrder` (work-orders.ts:837). The id list is stamped by
  `tools/registry/machinery-repair.ts:303–306,386` from
  `machinery.ts#pausedWorkOrderIdsForMachine` (1178–1192), which captures **every**
  `paused_operator` order bound to the machine — not just `pausedReason === 'machine breakdown'`.
- **Duplicate/gated path:** `scheduler/index.ts#resumeWeatherPausedOrders` (lines 1868–1969) has a
  *second*, correctly gated "repaired-machine recovery" loop for `pausedReason === 'machine
  breakdown'` that does call `autoResumeDecision` with `allowOperatorResume: true`. The
  machinery-system path therefore duplicates it and bypasses the gate.
- **Why it breaks the loop:** an agent sets `min_soil_temp` / `wind_below` / `lightning_clear`
  gates on an operator-paused order, then books an ordinary `repair_machine` with downtime on its
  bound machine. When `readyTick` elapses the order goes `active` regardless of those gates,
  closed agronomic window, smoke or lightning. `lat.md/scheduler.md` line 172 claims "resume
  conditions are enforced in every path" — false here.
- **Fix:** in `machinery-system.ts#completeReadyRepairs`, replace the direct `resumeWorkOrder`
  with `autoResumeDecision(order, context)` using engine-derived `observedConditionsForOrder`,
  `resumeWindowOpen`, `workWindowGateForOrder` and `allowOperatorResume: true` only for the
  genuine `'machine breakdown'` reason; keep the existing availability gate and add the gate to
  `pausedWorkOrderIdsForMachine` (or filter `pausedReason` in the completion pass).
- **Evidence:** source-verified.

## F3 [Medium] `set_resume_conditions` provider schema advertises keys the handler rejects, and hides two valid gates

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema('conditions')`
  (lines 1744–1757) publishes `min_soil_temp`, `max_soil_moisture`, `wind_below`,
  `no_rain_next_ticks` **plus camelCase aliases** `minSoilTemp`, `maxSoilMoisture`, `windBelow`,
  `noRainNextTicks`, with `additionalProperties: true`; it omits the closed-set members
  `smoke_index_max` and `lightning_clear`.
- **Mismatch:** `carry-over.ts#parseResumeConditions` (154–198) accepts only the six snake_case
  `RESUME_CONDITION_KEYS` (144–151) and throws `RangeError('unsupported resume condition: …')`
  for any camelCase key. `tools/registry/scheduler.ts#set_resume_conditions` (1283–1295) catches
  it and returns `VALIDATION_ERROR`, so the agent gets a confusing rejection for a key its own
  schema advertised.
- **Live caller chain:** provider schema → `set_resume_conditions` (registry/scheduler.ts:1250) →
  `setResumeConditions` (carry-over.ts:201) → `parseResumeConditions` → persisted
  `order.resumeConditions` (work-orders.ts:522) → read back through `observe-views.ts:4849–4851`
  and `get_work_orders`. Persistence itself works; only discovery/encoding is broken.
- **Fix:** align `input-schema-fallbacks.ts#toolArgSchema.conditions.properties` with
  `carry-over.ts#RESUME_CONDITION_KEYS` (add `smoke_index_max`, `lightning_clear`, drop the four
  camelCase aliases or normalize nested keys in `normalizeToolArgKeys`); update the tool
  description at registry/scheduler.ts:1254–1255 to name all six gates.
- **Evidence:** source-verified.

## F4 [Medium] `get_work_order_resume` reports manual eligibility as if it were automatic

- **Where:** `tools/registry/scheduler.ts#resumeContextFor` (lines 1545–1568) always sets
  `allowOperatorResume: true`, and `get_work_order_resume` (1176–1244) uses that context at
  line 1225. `resume_work_order` (1388) and `activate_work_order` (407) intentionally share it
  because a manual call may lift an operator pause.
- **Live caller chain:** agent read → `get_work_order_resume` → `autoResumeDecision` with
  `allowOperatorResume: true` → for a `paused_operator` order with satisfied gates returns
  `action: 'resume'`, `allowed: true`. The Night/dispatch paths (scheduler/index.ts:1831, 1933,
  2466) omit that flag and hold the same order (`WORK_ORDER_PAUSED`).
- **Why it breaks the loop:** an agent following the tool's guidance ("Return whether a paused
  work order can resume") will conclude an operator pause will auto-resume, then wait forever.
- **Fix:** add `autoResumeAllowed` to the read payload by computing a second decision with
  `allowOperatorResume: false`; keep `allowed` as the manual-resume answer and name it
  `allowedManually`.
- **Evidence:** source-verified.

## F5 [Medium] Night stale-cancel bypasses the documented single comparator and single cancel path

- **Where:** `engine/scheduler/index.ts#createSchedulerSystem` (lines 2354–2360) checks
  `isPaused(carried) && pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` **inline** and calls
  `cancelWorkOrder(carried, 'stale_paused_order')`. It never calls
  `carry-over.ts#isPastAutoCancelThreshold` (99–101) or `#applyResumeCancel` (750–796).
- **Doc claim:** `carry-over.ts#isPastAutoCancelThreshold` comment (92–98) says both the Night
  stale-cancel path and `autoResumeDecision` call it so the paths "can never disagree by a day";
  `lat.md/scheduler.md` line 74 says cancelled-order kind comes only from
  `#cancelParityKindForOrder` with one shared threshold.
- **Effect:** two independent comparisons can drift; the Night path emits `STALE_PAUSED_ORDER`
  and skips the `RESUME-CANCEL-*` notice and the `applyResumeCancel` settlement path.
- **Fix:** in `scheduler/index.ts` line 2357 call `isPastAutoCancelThreshold(pausedDays(...))`;
  route the cancellation through `applyResumeCancel` (or extract a shared `cancelForCap` helper
  used by both paths) and stamp the `cancelParityKindForOrder` kind in the notice data.
- **Evidence:** source-verified. (Carried forward from the prior audit's F3; still open.)

## F6 [Medium] The three day bounds use three different boundaries, and the observation countdown disagrees with the machine-hold release

- **Where:**
  - `carry-over.ts#isPastAutoCancelThreshold` (99–101): `pausedDays >= 21` — cancels at day 21.
  - `carry-over.ts#overdueCancelDue` (550–559): `overdueDays > 21` — cancels at day 22,
    despite the comment at 104–107 saying it "mirrors `AUTO_CANCEL_PAUSED_DAYS`".
  - `carry-over.ts#isStale` (388–397): `pausedDays > MACHINE_HOLD_DAYS` — releases at day 6.
  - `engine/observe.ts#carryoverObservation` (3749–3784) publishes
    `machineHoldRemainingDays = max(0, MACHINE_HOLD_DAYS - age)` (3766–3769), which reaches
    **0 at age 5 while the machine is still bound**, because `releaseStaleMachine` (405–417)
    also uses `isStale`.
- **Live caller chain:** `observe#buildObservation` (4370) → `carryover` slice → agent sees
  "0 days remaining" at day 5; Night `releaseStaleMachine` (scheduler/index.ts:2374) keeps the
  machine until the day-6 Night pass. Overdue policy (scheduler/index.ts:2398–2417) uses
  `overdueCancelDue`.
- **Tests (committed-artifact, not run):** `tests/unit/w3-power.test.ts:96–116` pins
  `>=21`; `tests/unit/engine/queue-discipline.test.ts:330–346` pins `>21`;
  `tests/unit/engine/paused-order-carryover.test.ts:75–76` pins `>5`. The divergence is therefore
  deliberate in tests but undocumented.
- **Fix:** either standardize on `>=` across all three and change `observe.ts#carryoverObservation`
  to `max(0, MACHINE_HOLD_DAYS + 1 - age)`, or publish an explicit boundary table in
  `lat.md/scheduler.md#Carry-over and resume` and add `releaseAfterDays` to the observation row.
- **Evidence:** source-verified + committed-artifact.

## F7 [Low] Cancel-parity kind helpers are cosmetic — no caller can change the cap by kind

- **Where:** `carry-over.ts#cancelParityKindForOrder` (335–344),
  `#isPausableCancelKind` (350–357) and `ResumeDecisionContext.cancelKind` (625).
- **Live caller chain:** `autoResumeDecision` (652) only reads `context.cancelKind ??
  cancelParityKindForOrder(order)` and passes the result to `isPausableCancelKind` (656), which
  returns `true` for all four kinds. Grep-verified: **no caller in `src/farmbench` ever sets
  `cancelKind`**. The Night path cancels directly (see F5) without the helper at all.
- **Why:** the documentation's "cancel parity" machinery cannot affect a decision; the cap is
  identical whatever the kind, so the option and helper are dead weight that can drift from the
  real paths.
- **Fix:** remove `cancelKind` from `ResumeDecisionContext` and collapse to one unconditional cap
  check, or give it real semantics (e.g., a per-kind sunk-cost settlement) and pass it from the
  Night path too.
- **Evidence:** source-verified.

## F8 [Low] `get_night_resume_plan` is unreachable by an agent in a 365-day provider run

- **Where:** `tools/registry/scheduler.ts#get_night_resume_plan` (1481–1521) declares
  `phase: 'N'`. It is the only `'N'`-phase tool in the registry.
- **Live caller chain:** `providerToolsForSession` (`providers/prompt.ts:1070`) filters
  `availableTools(session)` (`runner/dispatcher.ts:545,1719` → `availableToolsForState`), which
  uses the phase index; `runProviderDay` (`providers/session.ts:596,776`) drives
  `PHASE_WINDOWS['night'].maxRounds = 0`, so no night round ever offers or invokes it.
- **Why:** a published read-only view of the nightly decisions has no provider caller. The
  equivalent information is available from `get_work_order_resume` (phase `'*'`), so this is a
  discoverability/dead-tool defect, not a blocked decision.
- **Fix:** declare the entry `phase: '*'` (it is `readOnly: true`), or document it as
  operator/CLI-only and stop counting it as an agent-facing tool in the catalog.
- **Evidence:** source-verified.

## F9 [Low] Published resume helpers with no live production caller

- **Where / callers:**
  - `engine/operational-rule-helpers.ts#workOrderResumePriority` (8–10) — named in
    `lat.md/engine-support.md#Rules and calibration` as encoding resume policy; live callers:
    **none** (barrels + `tests/unit/engine/operational-rule-helpers.test.ts:16` only). Real
    ordering is `carry-over.ts#sortPausedOrdersForResume` (494–498).
  - `engine/commercial-helpers.ts#canResumePausedOrder` (88–116) — constructs a gateless probe
    order and returns `windowOpen`; live callers: **none** (barrels + tests only).
  - `carry-over.ts#pausedKindForReason` / `#isPausedKind` — see F1.
- **Why:** the prompt's rule: a helper with no caller is a finding. These publish a second,
  toy "resume policy" that cannot gate anything and can mislead an operator reading the barrel.
- **Fix:** delete the helpers and their barrel exports, or make `workOrderResumePriority` delegate
  to `sortWorkOrders` and call it from `sortPausedOrdersForResume`, and delete
  `canResumePausedOrder` in favour of `get_work_order_resume`.
- **Evidence:** source-verified (grep across `src/farmbench`).

## F10 [Low] One hold code conflates three different blockers

- **Where:** `carry-over.ts#autoResumeDecision` returns `code: 'FIELD_NOT_TRAFFICABLE'` for
  (a) a trafficability work-window hold (684), (b) missing observed conditions (721) and
  (c) unmet resume gates (731). The `ResumeDecision` union (578–599) has
  `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `NO_OPERATOR`, `WORK_ORDER_PAUSED` but no
  `RESUME_GATES_UNMET` / `FIELD_CONDITIONS_REQUIRED`.
- **Live caller chain:** agent → `get_work_order_resume` (registry/scheduler.ts:1225) and
  `resume_work_order` (1388) → `autoResumeDecision` → `decision.code` copied into the tool
  result (1238, 1414). Only the free-text `reason` distinguishes the cases.
- **Fix:** add `RESUME_GATES_UNMET` (and optionally `FIELD_CONDITIONS_REQUIRED`) to the union and
  a `failedCondition?: keyof ResumeConditions` field on the hold; register the codes in
  `tools/tool-codes.ts#TOOL_RESULT_CODES`.
- **Evidence:** source-verified. (Carried forward from prior F4; still open.)

## F11 [Low] Resume-cancel "settlement" is cosmetic: sunk cost is always zero

- **Where:** `carry-over.ts#autoResumeDecision` hardcodes `sunkCostCents: 0` on both cancel
  branches (662, 697). `applyResumeCancel` (750–796) only posts a ledger entry when `cost > 0`
  (762–774), so the "Cancellations book their sunk cost" contract in
  `scheduler/index.ts#applyResumeDecisionPlan` (2207–2210) never executes a debit.
- **Live caller chain:** Night `applyResumeDecisionPlan` (2224) / `resume_work_order` (1394) /
  `activate_work_order` (413) → `applyResumeCancel(..., decision.sunkCostCents=0)` → status
  change + `RESUME-CANCEL-*` notice only, no ledger posting.
- **Fix:** derive `sunkCostCents` from persisted order state (e.g., posted seed expense net of
  `restoreTransplantBatchAfterAbandonedPlanting`) or drop the settlement claim from the doc.
- **Evidence:** source-verified.

## F12 [Low] Generic `cancel_work_order` bypasses the resume decision for paused orders

- **Where:** `tools/registry/scheduler.ts#cancel_work_order` (503–546) calls
  `cancelWorkOrder(order, reason)` directly at line 533 with no `isPaused` branch, no
  `autoResumeDecision` and no `applyResumeCancel` notice/settlement.
- **Live caller chain:** provider → `cancel_work_order` → `cancelWorkOrder` (work-orders.ts:865).
  By contrast `activate_work_order` (407) and `resume_work_order` (1388) do consult the decision,
  and the Night pass cancels via its own inline path (F5). There are therefore three distinct
  exits from `paused_*` state.
- **Why:** the prompt's bypass probe is positive: an explicit cancel can terminate a paused or
  overdue order without the cap/window decision or the `RESUME-CANCEL-*` evidence. An agent
  cancel is arguably legitimate, but the documented "single cancel path" is not true.
- **Fix:** either route generic cancels of paused orders through `applyResumeCancel` so they emit
  the same notice/kind, or document that explicit agent cancels intentionally bypass the bounded
  auto-cancel rules and add a `cancelledBy: 'agent'` stamp for evidence.
- **Evidence:** source-verified.

---

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only. Source re-verification
found the following prior findings closed or materially changed:

1. **Prior F1 — "resume-decision refusals escape as HARNESS_ERROR" — RESOLVED.** The only live
   caller of `parseResumeConditions` with agent input,
   `tools/registry/scheduler.ts#set_resume_conditions` (1284–1295), now catches thrown errors and
   returns `VALIDATION_ERROR`. Every `autoResumeDecision` caller guards `isPaused` first
   (registry/scheduler.ts:403–405, 1203, 1338; `autoResumePlan` filters at carry-over.ts:803),
   and `reassignStaleMachine`'s only caller filters to paused weather/zone orders
   (scheduler/index.ts:1734–1742). `classifyToolError` (tool-codes.ts:1017–1030) still maps a bare
   `TypeError`/`RangeError` to `HARNESS_ERROR`, but none of these three helpers now leak one from
   a tool handler.
2. **Prior F5 — "no boundary tests" — RESOLVED (but not re-run).** Committed tests pin the exact
   boundaries: `tests/unit/engine/paused-order-carryover.test.ts:75–76` (machine hold day 5/6),
   `tests/unit/w3-power.test.ts:96–116` (pause cap 20/21), `tests/unit/engine/queue-discipline.test.ts:330–346`
   (overdue 21/22). These were read as committed artifacts, not executed.
3. **Prior F2/F3/F4 — still open, reframed.** The boundary mismatch is now F6, the night
   comparator bypass is F5, and the single hold code is F10. The current checkout adds two new
   high-severity bypasses (F1 pause kind, F2 repair completion) that the prior report did not
   identify.
