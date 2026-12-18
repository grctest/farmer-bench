# Stage 7 — Negative probe

**Question:** assign an unqualified or fatigued operator; does the order stay queued, not bound?

> **Probe status:** per the operator constraint, no fixed-seed `--seed 1` dispatcher/script probe
> and no test command were executed in this re-run. The answer below is derived from the live
> code paths and their callers, not from a re-observed run. Historical probe claims in the prior
> report are treated only as leads.

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Carry-over and resume` — "an ill, injured, exhausted or unqualified hand
  is refused with `OPERATOR_EXHAUSTED` and the order stays paused for another worker"; "the
  scheduler re-checks the bound hand every tick".
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` — `delegate_work_order`
  returns `APPROVAL_REQUIRED` for an over-limit order.

## What works (source-verified, static)

- **Booking refusal, state unchanged:** `tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  returns `{ state, code }` without mutating the order for:
  `NO_OPERATOR` (:278-284), owner `OPERATOR_EXHAUSTED` (:285-301), owner
  `OWNER_HOURS_EXCEEDED` (:302-315), hand `OPERATOR_EXHAUSTED` for fatigue/injury/illness
  (:318-348), `DAILY_HOURS_EXCEEDED` (:349-366), `NOT_CERTIFIED`/`REGULATORY_BLOCK` for spray
  (:367-403), `INSUFFICIENT_SKILL` for haul (:404-415), `OPERATOR_COMMITTED` (:417-434),
  `SPECIALTY_REQUIRED` (:435-456), and the shared `operatorQualifiedForOperation` refusal
  (:457-489).
- **Tool surface:** `tools/registry/scheduler.ts#activate_work_order` (:388-450) forwards the
  unchanged state and code; `resume_work_order` (:1312, :1368-1386) re-checks qualification and
  returns `OPERATOR_EXHAUSTED` without rebinding; `delegate_work_order`
  (`tools/registry/delegation.ts:276, 297-317`) refuses an unqualified candidate.
- **Dispatch refusal:** `runScheduler` selects a candidate only if
  `operatorQualifiedForOperation` is true (:1283-1302); with no free qualified hand it emits
  `CAPACITY_SHORTFALL` and the order stays `queued` (:1378-1402). An already-active order whose
  operator becomes exhausted/injured/ill is paused with `WORK_ORDER_PAUSED` and zero progress
  (:852-884), and one no longer qualified is paused at :938-962.
- **Observation confirms:** `get_observation` publishes `operatorQualified: false`,
  `operatorFatigue`, `daylightLegal`, status and `pausedReason`, so the agent can see that the bind
  did not happen (observe-views.ts:2084-2127, :4820-4862).

**Live-caller chain:** `tools/registry.ts` spreads `schedulerToolEntries` (:152) and
`delegation`/`workforce` entries; registry/scheduler.ts:442 → `activateOperationWorkOrder` →
`operatorQualifiedForOperation`; scheduler/index.ts:2282 → :2528 → :941/:1283-1373.

## What is broken or missing

- The refusal codes come from two layers with different payload shapes (inline activation checks
  vs the shared boolean helper re-derived at activation.ts:463-487), so a scripted probe must
  normalize them (F3/F4).
- **F1 (Medium, owner):** the negative probe "fatigued operator" is enforced for hands at both
  layers but for the owner only at booking; a stressed owner with `ownerWellbeingScore < 30` and
  fatigue < 90 passes the dispatch-side probe (see [03-fatigue-gate.md](03-fatigue-gate.md)).
- **F2 (Medium):** `get_work_order_resume` and manual resume feed `operatorAvailable: true`, so
  the read-only "can this resume?" answer can be green when no qualified operator is free.

## Fix

- Unify the refusal payload: have `operatorQualifiedForOperation` return a structured reason and
  have both activation and resume surface it.
- Apply the F1 and F2 fixes described in [06-system-wiring.md](06-system-wiring.md) and
  [03-fatigue-gate.md](03-fatigue-gate.md).

**Evidence:** source-verified; runtime behavior not re-probed (operator constraint).
