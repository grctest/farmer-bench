# Stage 4 — Auto resume: does `autoResumeDecision` resume only when conditions and bounds allow?

**Verdict: the state machine itself is correct and live in three paths; two entry-point defects
make its answer unreliable for the agent.** Manual and automatic eligibility share one context,
and the agent's only pause tool produces a status the machine refuses to auto-resume.

## Design intent

`lat.md/scheduler.md#Carry-over and resume` describes `autoResumeDecision` as the re-validation
state machine: a closed window cancels, an operator pause is never auto-resumed, and unmet gates
hold the order until fresh conditions are observed. Decision order "matters". The Night re-validation
plan is a published read (`get_night_resume_plan`).

## What works (source-verified)

`carry-over.ts#autoResumeDecision` (638–743) implements:
1. past-cap cancel via `isPastAutoCancelThreshold` (654–664);
2. work-window smoke / lightning / trafficability hold with `enablingTool` and `resumeAfterTick`
   (665–691);
3. closed agronomic window cancel (692–699);
4. plow-obligation hold via `plowObligationResumeDecision` (700–707);
5. operator-pause hold unless `allowOperatorResume` (708–717);
6. missing/unmet observed-gates hold (718–734);
7. no-operator hold (735–741);
8. otherwise `resume`.

Live callers:
- `scheduler/index.ts#resumeWeatherPausedOrders` → decisions at 1831 and (gated machine-breakdown
  recovery) 1933; both build context from `resumeWindowOpen`, `observedConditionsForOrder` and
  `workWindowGateForDispatch`; only `resume` calls `resumeWorkOrder` (1861, 1963).
- `scheduler/index.ts#createSchedulerSystem` Night → `autoResumePlan` (2466) →
  `applyResumeDecisionPlan` (2490) → cancel via `applyResumeCancel` (2224) or rebind via
  `resumeWorkOrder` (2259) after machine/operator re-checks (2233–2258).
- `registry/scheduler.ts#activate_work_order` (407), `#get_work_order_resume` (1225),
  `#resume_work_order` (1388), `#get_night_resume_plan` (1490).

`lat.md/scheduler.md#Activation parity` and `#Work orders` are consistent with the activation
re-check: a manual resume rebinds the operator and clears qualification/availability gates
(registry/scheduler.ts:1365–1387).

## What is broken or missing

- **F1 (high):** every agent pause becomes `paused_operator` (`registry/scheduler.ts:487`), and
  step 5 above holds it forever. The agent cannot stage the documented "pause → set gates →
  auto-resume" experiment with its own tool. `pausedKindForReason` (carry-over.ts:306–315) has no
  caller despite the comment "Pause tools use this, never a literal".
- **F4 (medium):** `resumeContextFor` (registry/scheduler.ts:1545–1568) always passes
  `allowOperatorResume: true`, so `get_work_order_resume` reports `allowed: true` for a manual
  resume of an operator pause even though Night/dispatch hold it.
- **Doc-order mismatch (low):** `lat.md/scheduler.md` line 72 says "past-cap or closed window
  cancels, operator pauses hold, smoke/lightning/trafficability hold …", but the code checks the
  work-window hold (step 2) *before* the closed-window cancel (step 3). With both conditions
  true the order is held, not cancelled.
- **F10 (low):** all three hold causes (trafficability, missing observations, unmet gates) share
  `FIELD_NOT_TRAFFICABLE`.
- **F8 (low):** `get_night_resume_plan` is phase `'N'` and unreachable in a provider run with
  zero night rounds.

## How to fix

- Wire `pausedKindForReason` into the pause tool (F1); split manual/auto in the read (F4);
  reorder or re-document the decision precedence; add a distinct gate-failure code (F10); move
  the night plan read to phase `'*'` (F8).

## Evidence labels

source-verified for the decision body and all four caller chains; committed-artifact for the
boundary test `tests/unit/w3-power.test.ts:96–116` (read, not run); no runtime probe.
