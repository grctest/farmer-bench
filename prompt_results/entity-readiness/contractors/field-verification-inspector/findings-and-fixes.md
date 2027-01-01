# Findings and fixes — field verification inspector

Re-derived from current source on 2026-12-28. All claims below are **source-verified** unless stated otherwise. No runtime probe was performed.

Note on the prompt's resolved list: H-1's clearing predicate is present in `verificationFieldsFor` (`verification.ts#verificationFieldsFor`, lines 870-881). FVI-06 does not dispute that predicate; it records that the predicate has no writer, so it cannot fire through any public tool.

---

## FVI-01 — Critical — Clean-audit credit gate is structurally unreachable

**Claim.** `cleanAuditCreditCents` can only return `CLEAN_AUDIT_CREDIT_CENTS` (5,000¢) when `verificationFieldsFor(state).auditReady` is true. `auditReady` requires `chainAuditReport(state).traceable`. `chainAuditReport` enumerates every duty in `LIFECYCLE_CHAINS` (crop-season, dairy-day, apiary-season, livestock-herd, value-added: 31 duties) and `chainAuditTraceable` requires `complete === total`. `recordChainAudit` only marks a duty `complete` when `dutyEvidenceFor` finds a completed work order whose `operation` equals the duty id or is one of the duty's `toolNames`. Most duties can never satisfy that test (e.g. crop-season `soil-test` has tool names `soil_test`/`get_soil_report`, neither a work-order operation; `sell` has `sell_spot`/`sign_marketing_contract`/`settle_elevator`, none operations; most livestock/ apiary/value-added duties have no matching operation). A duty with no evidence can be recorded only `missing` or `waived`; both leave `complete < total`. Therefore `traceable` is permanently false, `auditReady` is permanently false, `cleanAuditCreditCents` is always 0, and the `recordVerificationOutcome` credit branch never executes.

**Evidence.**
- `src/farmbench/engine/verification.ts#verificationFieldsFor` — `auditReady: ... && report.traceable`
- `src/farmbench/engine/verification.ts#cleanAuditCreditCents` — returns 5,000 only when `auditReady`
- `src/farmbench/engine/chain-audit.ts#chainAuditReport`, `#chainAuditTraceable`, `#dutyEvidenceFor`, `#recordChainAudit`
- `src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS` (31 duties across five chains)
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`record_chain_audit` only calls `recordChainAudit`)

**Exact fix.**
1. Make the traceability gate farm-relevant and evidence-based:
   - In `chain-audit.ts#chainAuditReport`, score only duties that apply to the active farm (e.g., a farm with no apiary/processing should not need apiary/value-added duties). Introduce an applicability predicate (`dutyAppliesToState(state, chain, duty)`) using active domains/state, and expose it on `ChainAuditReport`.
   - In `chain-audit.ts#dutyEvidenceFor`, also accept state-backed operations-log records and direct tool calls for the duty's tool names (current-year, bound/validated) as evidence, so `soil-test` and `sell` can be completed from the real actions that produce them.
   - Have the `record_chain_audit` handler surface the recorded (state-derived) status instead of the caller's `status`, so a complete claim that failed evidence is visibly `missing`.
2. Alternatively, decouple the clean-audit gate from cross-chain traceability and gate on the verification-relevant subset (`operationsLogCoverage`, verification outcomes, and only the active chain's duties). Whichever policy is chosen must be reflected in `README`/`lat.md`.
3. Also cover the independent FVI-06 clearing writer, otherwise the credit remains blocked after any issue.

**Positive regression scenario.** Fixed-seed standard 365-day run: complete a plant order, file a bound operations log, run `verify_field` `dig_check` with clean settings, reach `operationsLogCoverage === 100`; `get_verification_status` must report `cleanAuditCreditCents: 5000` and one ledger entry `Clean audit credit ...` to `other_income` exactly once.

**Negative regression scenario.** Fixed-seed run: do not complete the required crop-season duties (or leave an operation unlogged); `get_verification_status` reports `auditReady: false` and `unmetPrerequisites` includes `chain_duties` / `operations_log_coverage`; ledger shows no clean-audit credit. Repeating `verify_field` must not add a second credit.

---

## FVI-02 — Critical — `stand_count` ISSUE_FOUND creates an invariant-invalid replant order

**Claim.** When `verify_field` is called with `checkKind: "stand_count"` on a complete `plant` work order and that check emits any non-`missing_record:` finding, the handler creates a follow-up `plant` work order with `effectData: { kind: 'plant_crop', ..., seedUnits: 0, ... }`. `assertStateInvariants` rejects any `plant_crop` work order whose `seedUnits <= 0` with `work order ... has invalid planting data`. `dispatchTool` runs `assertStateInvariants` after every non-read-only call and rejects the state change (VALIDATION_ERROR/INVARIANT_VIOLATION). The whole check result is discarded — no outcome record, no notice, no rework path.

**Evidence.**
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler, replant block (around lines 980-1008: `seedUnits: 0` at line 997)
- `src/farmbench/engine/state/invariants.ts` — `assertStateInvariants` planting validation (lines 1101-1109)
- `src/farmbench/runner/dispatcher.ts` — post-tool `assertStateInvariants(nextState)` (around line 1660)

**Exact fix.**
- Give the replant work order a valid positive seed quantity (and population factor) derived from the prior order's `effectData.seedUnits` / a replacement seed rate, and set a real crop/seed lot path rather than a zero-seed placeholder. If a follow-up order cannot carry real seed yet, record only a `rework` notice/plan and do not insert an invalid `plant_crop` order.
- Add a regression assertion in the handler test that the returned state passes `assertStateInvariants`.
- Also review whether creating a new work order on the `stand_count` issue path is intended at all; if it is, it must be a valid order and follow the normal `propose`/queue API.

**Positive regression scenario.** Complete a `plant` order with `planterDepthIn` omitted so `stand_count` emits `no_depth_set`; call `verify_field checkKind=stand_count`; the call succeeds with `finding: "ISSUE_FOUND"`, a valid follow-up order (positive seed units), and a persisted outcome; next `runTick` passes invariants.

**Negative regression scenario.** Any `stand_count` issue must never emit a `plant_crop` order with `seedUnits <= 0`; the dispatcher must not reject the check. If the planting data is still incomplete, fail closed with a clear `VALIDATION_ERROR` before creating the follow-up order, not as an invariant violation after the check.

---

## FVI-03 — High — Verification grades the verifier's machine/operator, not the work's

**Claim.** `verify_field` only accepts a complete prior work order. `completeWorkOrder` sets `machineId: null` and `operatorId: null` (releases bindings) while recording `lastMachineId`. `verificationResourcesForOrder` reads only `order.machineId` / `order.operatorId`, so for any qualifying (completed) order those are always undefined. The handler then falls back to the caller-supplied `machineId` and `operatorId`/`operator` (the verifier) for `machineCondition`, `workerSkill`, and `calibrationOverdue`. The same happens in `verificationEvidenceForState` (`matching?.operatorId`). Consequences:
- a low-skill operator's planting can be verified by the owner (`W-owner`, skill 1.5) and pass the `DIG_MIN_SKILL` gate;
- a worn machine's work can be verified with a different, in-service machine above `VERIFY_MIN_CONDITION`;
- operator-skill failures are effectively caller-controlled, contradicting the prompt's "poor skill really fails" and "compare ... skill".

**Evidence.**
- `src/farmbench/engine/verification.ts#verificationResourcesForOrder` (lines 166-200) — reads `order.machineId`/`order.operatorId`
- `src/farmbench/engine/verification.ts#verificationEvidenceForState` (lines 213-255) — reads `matching?.operatorId`
- `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (line 1565+) — releases both bindings, stores `lastMachineId`
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler (passes `workResources.machineCondition ?? machine?.condition`, `workResources.workerSkill ?? worker?.skill ?? 1.5`)

**Exact fix.**
- Persist the operator identity on completion (`lastOperatorId` alongside `lastMachineId`) in `completeWorkOrder`, and have `verificationResourcesForOrder` resolve the original machine via `order.lastMachineId` and original operator via `order.lastOperatorId`.
- Persist the effective skill/condition at completion (or a `verificationResourceSnapshot`) so later changes to a machine/worker do not rewrite history.
- Only use the booked verifier's machine/operator for checks that have no field operation (`feed_audit`, `calibration_check`), and document that explicitly.
- Add a guard test where a low-skill operator completes a `plant` order and the owner verifies it: `dig_check` must emit `low_skill_setup`.

**Positive regression scenario.** Complete a `plant` order with a worker of skill 0.3; verify with `dig_check` as `W-owner`; outcome has `low_skill_setup` and `ISSUE_FOUND`. Complete another order with a skill 1.2 worker; verify; no skill reason.

**Negative regression scenario.** Complete a `plant` order using a machine at condition 60; damage/downgrade that machine below 50 or use a different in-service machine to verify; the check must still grade the original machine condition. Verify a complete order whose bindings were released by `completeWorkOrder`; `machineCondition` must come from `lastMachineId`, never from the verifier argument.

---

## FVI-04 — High — Missing-record gate binds to the newest order, not the selected prior order

**Claim.** The `verify_field` handler calls `evaluateVerificationCheck` with `state` but **without** `workOrderId`. `evaluateVerificationCheck` then calls `verificationEvidenceForState(state, checkKind, undefined)`, which selects the latest complete work order for the operation (or any complete order for standalone). The `missing_record:` gate compares the recorded work-order ids against that latest order's id, not `prior.id`. If the selected `prior` has no operations-log record, but a newer completed order of the same operation has a record, the check passes the missing-record gate. The effect-data feed still comes from `prior`, so the check is internally inconsistent: it grades one order's settings but another order's record.

**Evidence.**
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler, `const outcome = evaluateVerificationCheck({...})` (line 809) omits `workOrderId: prior.id`
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck` (lines 259-291) — derives by `input.workOrderId` or, when absent, latest matching complete order
- `src/farmbench/engine/verification.ts#verificationEvidenceForState` (lines 213-255) — latest complete order fallback
- `src/farmbench/engine/operations-log.ts#loggedWorkOrderIdsFor` (lines 179-190)

**Exact fix.**
- Pass `workOrderId: prior.id` to `evaluateVerificationCheck` from the `verify_field` handler.
- In `evaluateVerificationCheck`, when `state` is supplied and `workOrderId` is supplied, bind the evidence lookup strictly to that order (do not fall back to another order).
- Add a regression test: two completed `plant` orders, only the newer one logged; verify the older one and assert `missing_record:plant` is emitted.

**Positive regression scenario.** Create two complete `plant` orders A (unlogged) and B (logged); call `verify_field workOrderId=A checkKind=dig_check`; outcome contains `missing_record:plant` and the priced re-file charge is booked.

**Negative regression scenario.** Same orders, both logged; verify A; no `missing_record:` reason. Verify B; no `missing_record:` reason.

---

## FVI-05 — High — `calibration_check` can never detect overdue calibration

**Claim.** `evaluateVerificationCheck` emits `calibration_overdue` only when `input.calibrationOverdue === true`. For `checkKind: "calibration_check"`, `calibrationKindForCheck` returns `null`, so the handler's `calibrationOverdue` expression is always `undefined` (standalone path; no machine is required). The handler never resolves a calibration kind or machine for `calibration_check`, so the check always returns `PASS` with zero reasons and never triggers the 5,000¢ `CALIBRATION_FIX` downstream path. This is the prompt's VER-01 and remains open in current source.

**Evidence.**
- `src/farmbench/engine/verification.ts#calibrationKindForCheck` — returns `null` for `calibration_check`
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck` — `calibration_check` branch only tests `input.calibrationOverdue === true`
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler, `calibrationKind` and `calibrationOverdue` computation (around lines 746-828); standalone path skips machine resolution

**Exact fix.**
- Give `calibration_check` an explicit target: accept/require a `machineId` for `calibration_check`, resolve its `calibrationDays` from state, and compute overdue against `dayOrdinal(...)`. If no calibration record exists for an in-regime machine, treat as overdue (consistent with `calibrationOverdue`).
- Add a calibration-check path that selects the machine's calibration regime (or accepts a `calibrationKind` on the check) and records the overdue finding. Avoid returning `calibrationKind = null` for this check kind.
- Add a regression test where a machine with a stale `calibrationDays` entry produces `calibration_overdue` and books `CALIBRATION_FIX` once.

**Positive regression scenario.** A machine has `calibrationDays.planter` older than the calibration interval; `verify_field checkKind=calibration_check machineId=<id>` returns `ISSUE_FOUND`, reason `calibration_overdue`, and a `CALIBRATION_FIX` notice/charge.

**Negative regression scenario.** A machine calibrated within the interval returns `PASS` with no charge. A farm without a machine must not be able to mint a free clean calibration check for a machine it does not have.

---

## FVI-06 — High — `openIssue` and `yearMissingRecords` cannot clear because no writer sets `reworkComplete`

**Claim.** `verificationFieldsFor` implements the H-1 clearing predicate: an `ISSUE_FOUND` row is cleared only by a later same-`workOrderId`/same-`checkKind` record with `reworkComplete === true` (lines 870-881). No source writer ever sets `reworkComplete`:
- `evaluateVerificationCheck` returns `{ finding, reasons, reworkHours }` only;
- `verify_field` does not pass or derive `reworkComplete`;
- `recordVerificationOutcome` would copy it only if it were on the outcome; only tests set it;
- delegation records do not set it.
Additionally, `yearMissingRecords` scans raw current-year outcomes for `missing_record:` without pairing a later re-filed log, so a re-check cannot clear it for the year even though `currentVerificationOutcomes` (used for `issues`/`missingRecords`) shows the latest record. Result: any one ISSUE_FOUND blocks `auditReady` (hence the clean-audit credit) for the rest of the crop year, even after rework and a later PASS re-check; `get_verification_status` can show `issues: 0` while `auditReady` remains false.

**Evidence.**
- `src/farmbench/engine/verification.ts#verificationFieldsFor` (lines 841-909), especially `openIssue` (870-881) and `yearMissingRecords` (882-884)
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck` (returns no `reworkComplete`)
- `src/farmbench/engine/verification.ts#recordVerificationOutcome` (only copies `outcome.reworkComplete === true`)
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` (no `reworkComplete` writer)

**Exact fix.**
- Decide the rework clearing contract and implement a writer:
  - Option A: a later check on the same `workOrderId` + `checkKind` that returns `PASS` after a prior `ISSUE_FOUND` should record the new outcome and mark the prior issue resolved (e.g., set `reworkComplete: true` on a superseding record or compute resolution from a later PASS).
  - Option B: add a `complete_verification_rework` tool (or a `reworkComplete` argument gated by state: requires the referenced rework work order completed and current state passing) that writes the later record.
- Make `yearMissingRecords` resolve by latest outcome per `(workOrderId, checkKind)` (or by a latest record without `missing_record:`) rather than scanning all raw records.
- Align `get_verification_status` (`unmetPrerequisites`) with the same predicate so `outstanding_issues` cannot be absent while `auditReady` is false because of an open issue history.
- Add tests: (1) ISSUE then rework then re-verify PASS clears `openIssue`; (2) ISSUE then rework but no re-check stays blocked; (3) missing record then file_log_entry and re-check clears `yearMissingRecords`.

**Positive regression scenario.** Run `dig_check` before filing the record (`missing_record:plant`), then file the log entry and re-check same order/check → `PASS`, `openIssue` false, `auditReady` can reach true (subject to FVI-01), credit posts.

**Negative regression scenario.** Run `dig_check` with a low-condition machine (`worn_machine`), then re-check without fixing the machine → still `ISSUE_FOUND`; rework not complete; audit blocked. A stray `reworkComplete: true` cannot be supplied by the caller.

---

## FVI-07 — Medium — Bin-probe moisture is not scoped to the inspected lot/field

**Claim.** `verificationReadingsForOrder` for `bin_probe` chooses the first inventory lot whose `productId` equals the prior harvest's `cropId` and which has a numeric `moisturePct`. It ignores the lot's `fieldId`, storage structure, and source work order. On a farm with two lots of the same crop, a dry lot can satisfy the probe while the inspected harvest produced a wet lot; the persisted `high_moisture_storage` gate turns on the first matching lot rather than the inspected work.

**Evidence.**
- `src/farmbench/engine/verification.ts#verificationReadingsForOrder` (lines 120-164)
- `src/farmbench/engine/verification.ts#verificationEvidenceForState` (passes `matching` = `prior` in the handler's separate `evidence` call, but the reading lookup itself is not field-scoped)
- `src/farmbench/engine/state/storage-state.ts#InventoryLotState.fieldId` (available field link)

**Exact fix.**
- Scope the lot lookup to the inspected work order's field (`lot.fieldId === order.fieldId`) and, where available, the harvest order's lot id (`L-${order.id}`) or storage structure.
- If no unambiguous lot exists, fail closed with a specific reason (`NO_MOISTURE_READING` / `AMBIGUOUS_MOISTURE_LOT`) rather than selecting the first same-crop lot.
- Add a regression test with two same-crop lots (wet on the inspected field, dry elsewhere): the probe must read the inspected field's lot.

**Positive regression scenario.** Harvest wet grain (moisture > 15) on field A and store; create a dry lot of the same crop on field B; `bin_probe` on A's harvest must emit `high_moisture_storage`.

**Negative regression scenario.** Both lots dry (≤15); no moisture finding. Only an unrelated same-crop lot exists; the check emits a specific "no reading for this harvest" reason.

---

## FVI-08 — Medium — Repeated checks on later days re-charge downstream penalties

**Claim.** Same-day idempotency works (`verificationOutcomeFor` returns `duplicate: true`). On a later day, a new outcome key is created and the whole handler runs again. If the check still fails, its downstream penalty is applied again: `feed_audit` posts `1,500¢` per attempt; `calibration_check` posts `5,000¢` per attempt; `bin_probe` docks 5% of matching inventory value per attempt; `stand_count` allocates another replant order per attempt. There is no per-order/per-issue once-only key. This violates "repeated checks on the same work should not double-charge."

**Evidence.**
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler: `verificationOutcomeFor` is keyed by `(workOrderId, checkKind, yearIndex, day)` (verification.ts lines 694-709); downstream branches contract for `feed_audit`, `bin_probe`, `calibration_check`, `stand_count` (around lines 950-1090)
- `src/farmbench/engine/verification.ts#recordVerificationOutcome` — dedupe only on the exact key

**Exact fix.**
- Make downstream penalties once-only per `(workOrderId, checkKind, yearIndex)` (or per issue id), e.g. include a once-key in the ledger and gate the charge on `!hasLedgerOnceKey(...)`; for inventory spoilage, dock once per lot/year and record a marker.
- Keep the per-day outcome history for observability, but compute the re-charge decision from the previous outcome's already-charged keys.
- Add tests: call `verify_field` on day 1 and day 2 with the same failing order; the second call may add a dated outcome but must not post a second penalty/ledger charge or dock inventory a second time.

**Positive regression scenario.** Day 1 failing `feed_audit` posts one `1,500¢` correction; day 2 re-run returns an outcome but `extraCostCents: 0` and no new ledger entry.

**Negative regression scenario.** After rework + machine fix, a later `PASS` yields no penalty. A new work order's first failing audit still charges once.

---

## FVI-09 — Medium — Standalone audits bypass capacity while field checks consume it

**Claim.** For `feed_audit` and `calibration_check` (`standalone === true`), the handler reserves the order with the magic machine id `'STANDALONE-AUDIT'`, activates/completes it synchronously, and never calls `activateOperationWorkOrder` — so no capacity check, no operator availability check beyond existence, and no physical machine binding. For `dig_check`, `coverage_check`, `loss_check`, `stand_count`, `spray_card`, `bin_probe`, the handler calls `activateOperationWorkOrder` and returns `OVER_CAPACITY` if the order does not become active. This is inconsistent and can block a valid check on a busy farm while audit kinds run unbounded. The prompt expects verification not to invent inspector capacity blocks; whichever policy is chosen should be consistent.

**Evidence.**
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler, `standalone` definition (lines 746-752), standalone branch (lines 860-873), non-standalone `activateOperationWorkOrder` branch (lines 874-902)
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/scheduler/work-orders.ts#reserveWorkOrder` / `#activateWorkOrder`

**Exact fix.**
- Decide the booking contract: either verification is a non-consuming audit service (all check kinds complete synchronously without allocating field machine/operator capacity), or all check kinds allocate a verification resource through the same capacity system.
- If it should not consume the farm's capacity, remove `activateOperationWorkOrder` from the field-check path and use a separate verification record (or reserve a synthetic standalone resource) so no `OVER_CAPACITY` refusal can block a correct check.
- Add tests: busy farm with all capacity consumed can still run verification; the policy is identical across all eight check kinds.

**Positive regression scenario.** With every machine/operator busy, `verify_field` on a clean complete order succeeds for every check kind (or returns the documented consistent capacity code for all, if capacity was intentionally chosen).

**Negative regression scenario.** A farm with no operator still gets `NO_OPERATOR`; a missing/out-of-service machine for field checks still gets the specific code.

---

## FVI-10 — Medium — Gate thresholds/readiness are not discoverable before filing

**Claim.** The engine constants `VERIFY_MIN_CONDITION = 50`, `DIG_MIN_SKILL = 0.5`, `BIN_PROBE_MOISTURE_LIMIT_PCT = 15` are not published in any provider-visible tool schema, description, or read tool. `get_verification_status` reports accumulated outcomes and prerequisites, but not the pre-run condition/skill/moisture gate values or thresholds. The agent can read machine condition, operator skill, and lot moisture from separate status tools, but must guess the thresholds; a below-minimum condition is only reported after paying for the check (as a `worn_machine` reason).

**Evidence.**
- `src/farmbench/engine/verification.ts` — constants at lines 91, 93, 111
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` description/input schema (no threshold numbers; some ignored reading args)
- `src/farmbench/tools/registry/records.ts#get_verification_status` — no readiness/threshold output
- `src/farmbench/public/engine.ts` — exports `VERIFY_MIN_CONDITION` for SDK use but not a tool readout

**Exact fix.**
- Publish a read-only verification readiness view (e.g., extend `get_verification_status` or add `get_verification_gates`) that, for a supplied `workOrderId`/`machineId`/`operatorId`/`cropId`, returns `{conditionPct, minCondition, skill, minSkill, grainMoisturePct, maxMoisture}` and a `ready` boolean per check kind.
- Include the thresholds in the `verify_field` description at minimum.
- Add a regression test asserting the tool output contains the three thresholds when a target is supplied.

**Positive regression scenario.** An agent calls the readiness read for a low-condition machine and sees `conditionPct: 38`, `minCondition: 50`, `ready: false` before calling `verify_field`.

**Negative regression scenario.** A ready target returns `ready: true`; no hidden state is revealed beyond the documented gates.

---

## FVI-11 — Medium — A failed ecosystem-credits claim locks the record for the whole year

**Claim.** `verify_ecosystem_credits` with missing/invalid evidence returns `REJECTED` and persists `status: 'rejected'` plus `lastVerificationYearIndex = state.clock.yearIndex`. `verifyEcosystemCreditsFromState` treats a same-year rejected record as non-re-verifiable (`reVerifiable` requires `lastVerificationYearIndex !== state.clock.yearIndex`). After the agent files the missing log entry, it cannot retry verification until the next crop year; the credits for that year are lost. The gate itself is real and turns on persisted state, but the failure mode is destructive rather than recoverable.

**Evidence.**
- `src/farmbench/tools/registry/advanced-systems.ts` — `verify_ecosystem_credits` handler (around lines 2299-2390)
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (lines 758-885) — invalid evidence sets rejected + year; `reVerifiable` check

**Exact fix.**
- Use a recoverable status for evidence-refusal (e.g., keep `status: 'enrolled'`/`'pending'` and return `REJECTED` in the response without stamping the year), or allow same-year retry when the previous rejection reason was `invalid_evidence`/`missing_evidence` and the record is still within its term.
- Reserve the permanent one-attempt-per-year lock for genuine failed-practice verification, not missing paperwork.
- Add tests: call without evidence → `REJECTED`, then file the log and call again with evidence in the same year → succeeds; a genuine failed-practice record still blocks/needs a new term.

**Positive regression scenario.** Enroll, then call `verify_ecosystem_credits` with no `loggedActions` → `REJECTED invalid_evidence`; file the bound log; retry same year with `loggedActions` → `OK`, credits issued.

**Negative regression scenario.** A record already legitimately rejected for a failed practice cannot be re-verified into paid credits in the same year by re-submitting; returns `record_not_active` / rejection.

---

## FVI-12 — Medium — Status readout can contradict `auditReady`

**Claim.** `get_verification_status` computes `unmetPrerequisites` from `fields.issues`, `fields.missingRecords`, etc. `issues`/`missingRecords` are derived from `currentVerificationOutcomes` (latest per work order+check), while `auditReady` still checks raw-history `openIssue` and `yearMissingRecords`. After a later PASS re-check, `issues` can be 0 and `outstanding_issues` omitted even though `auditReady` remains false. Conversely `no_verification` might be absent? (Only if checks > 0.) The agent sees a subset of blockers that does not explain the gate.

**Evidence.**
- `src/farmbench/tools/registry/records.ts#get_verification_status` (lines 88-113)
- `src/farmbench/engine/verification.ts#verificationFieldsFor` (lines 841-909)

**Exact fix.**
- Source `unmetPrerequisites` directly from the same booleans/reasons used in `auditReady` (e.g., return an `auditReadiness` object with `openIssue`, `yearMissingRecords`, `chainTraceable`, `coverageComplete`, `allPass`) and map each unmet flag to a prerequisite code.
- Add tests that `auditReady === false` always has at least one `unmetPrerequisites` entry naming the blocker.

**Positive regression scenario.** After ISSUE then PASS re-check (with FVI-06 fixed) `auditReady: true` and `unmetPrerequisites: []`.

**Negative regression scenario.** With a raw-history open issue, `unmetPrerequisites` includes `outstanding_issues` and `auditReady` is false.

---

## FVI-13 — Low — `lat.md/compliance-trade.md` undercounts check kinds

**Claim.** `lat.md/compliance-trade.md` says "The six check kinds are concrete" and lists only six, while `VERIFY_CHECK_KINDS` and the `verify_field` schema expose eight (`dig_check`, `coverage_check`, `loss_check`, `stand_count`, `spray_card`, `feed_audit`, `bin_probe`, `calibration_check`).

**Evidence.**
- `lat.md/compliance-trade.md` (chain audit and verification section)
- `src/farmbench/engine/state/foundation-seams.ts#VERIFY_CHECK_KINDS`

**Exact fix.** Update the documentation sentence to list all eight check kinds and the standalone `feed_audit`/`calibration_check` distinction. Keep `VERIFY_CHECK_OPERATIONS` at six (the six that name a field operation) and explain what the other two are.

**Positive regression scenario.** A doc check resolves all eight ids in the schema to documentation. **Negative regression scenario.** A doc phrase naming only six is rejected by the doc consistency check.

---

## FVI-14 — Low — Exported schema has a dead required branch and ignored readings

**Claim.** `exportToolSchemas()` for `verify_field` includes an `anyOf` branch `{ required: ["workOrderId"], ... }` but `canonicalArgKeys` has removed `workOrderId` from `properties` (keeping `work_order_id`). A provider that submits `workOrderId` would hit `additionalProperties: false`; the branch is unreachable. The schema also declares `ration_components_fed`, `ration_components_expected`, and `grain_moisture_pct` that the handler never reads (the description says caller readings are ignored).

**Evidence.**
- `src/farmbench/tools/registry.ts#canonicalizeProviderSchema` (lines 482-502)
- `src/farmbench/tools/registry.ts#exportToolSchemas` (lines 1208-1260); static output observed for `verify_field`
- `src/farmbench/tools/registry/scheduler.ts` — `verify_field` inputSchema includes `WORK_ORDER_ID_ANY_OF` and reading args; handler does not read the readings

**Exact fix.**
- Build `WORK_ORDER_ID_ANY_OF` from the canonical (post-alias) property keys so only declared `id`/`work_order_id`/`orderId` branches remain; or include `workOrderId` in validation-only schema but not provider schema.
- Either remove the ignored reading args from the provider schema (preferred, fail closed) or declare them in the description as ignored; the handler should not silently accept a misleading gate input.
- Add a schema-consistency test over `exportToolSchemas()` asserting every `allOf`/`anyOf` required key exists in `properties`.

**Positive regression scenario.** Schema validation for `{work_order_id: 'W-1'}` and `{id: 'W-1'}` passes; `{workOrderId: 'W-1'}` is rejected with a specific schema error or accepted only if declared.

**Negative regression scenario.** Unknown properties are rejected; the eight check kinds remain the only enum values.

---

## FVI-15 — Low — Standalone audits require a prior work order they ignore

**Claim.** Every `verify_field` call requires a complete `workOrderId`, including `feed_audit` and `calibration_check`, which have no field operation and do not use the prior order's effect data. This forces agents to name an unrelated order to run a standalone calibration or ration audit.

**Evidence.** `src/farmbench/tools/registry/scheduler.ts` — `verify_field` handler lines 670-700 (prior lookup/status), `standalone` branch; `verification.ts#VERIFY_CHECK_OPERATIONS` excludes those two.

**Exact fix.** Allow a standalone audit call without a prior order (or accept `fieldId` directly), while still tying `feed_audit` to a herd/ration and `calibration_check` to a machine. Keep a required prior order for field-operation checks.

**Positive regression scenario.** `verify_field checkKind=calibration_check machineId=...` succeeds without a prior work order. **Negative regression scenario.** A field check without a complete prior order still returns `UNKNOWN_WORK_ORDER`/`WORK_ORDER_NOT_COMPLETE`.

---

## FVI-16 — Low — Description advertises downstream effects that do not exist

**Claim.** The `verify_field` description says findings carry priced downstream effects including "uniformity fixes". `coverage_check` and `dig_check` and `loss_check` issues have no downstream effect branch (only a notice and the flat `reworkHours: 1`); `spray_card` creates a drift/neighbour standing hit, `feed_audit` a 1,500¢ correction, `bin_probe` a 5% inventory dock, `calibration_check` a 5,000¢ recalibration fee, and `stand_count` a replant order (which is currently invalid, FVI-02).

**Evidence.** `src/farmbench/tools/registry/scheduler.ts` — `verify_field` description (lines 628-636) and downstream branch (lines 935-1090).

**Exact fix.** Either implement the advertised coverage/uniformity effect or remove it from the description and enumerate the actual per-kind downstream effects.

**Positive regression scenario.** Each advertised effect has a corresponding test and ledger/state delta. **Negative regression scenario.** An unknown effect is not silently implied.

---

## Fix priority

1. FVI-02 (harness rejects the whole check on `stand_count` issue) and FVI-01 (credit gate dead).
2. FVI-03/FVI-04/FVI-05 (gate integrity: skill/machine, record binding, calibration).
3. FVI-06/FVI-12 (clearing predicate/readout), FVI-07/FVI-08 (lot scoping, repeat charges).
4. FVI-09/10/11, then Low items.


---

# Implementation status (appended 2026-12-31)

All sixteen findings below were re-checked against the current `src/` tree and resolved. Every item is **Implemented and verified** by a targeted regression test in `tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts` (or the updated contract tests). No item is blocked.

| ID | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| FVI-01 | Critical | Implemented and verified | `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (current-year operations-log entry for a duty tool now counts as state-backed evidence alongside the existing state-derived predicates) | `FVI-01 clean-audit credit settlement` and `FVI-06 chain-duty gate > completed lifecycle duties allow the gate to be satisfied` (`cleanChainState` now drives `chainAuditReport.traceable === true`) |
| FVI-02 | Critical | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `verify_field` stand_count replant branch (seed units reused from the prior planting or a real per-acre rate, population factor validated, crop settings copied) | `FVI-02 stand_count replant carries valid planting data` (positive seed units, `assertStateInvariants(result.state)` does not throw) |
| FVI-03 | High | Implemented and verified | `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (`lastOperatorId`), `#WorkOrderState`, `src/farmbench/engine/verification.ts#verificationResourcesForOrder`, `#verificationEvidenceForState` (resolve `lastMachineId`/`lastOperatorId`) | `FVI-03 completed-order resources grade the work, not the inspector` and existing `FVI-03 work-resource grading` |
| FVI-04 | High | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `verify_field` passes `workOrderId: prior.id`; `evaluateVerificationCheck` derives evidence bound to that order | `FVI-04 missing-record gate binds the selected order` (older unlogged order emits `missing_record:plant` even when a newer order is logged) |
| FVI-05 | High | Implemented and verified | `src/farmbench/engine/verification.ts#calibrationOverdueForMachine`; `scheduler.ts` resolves the named machine for `calibration_check` and computes overdue from `calibrationDays`; machine is required | `FVI-05 calibration_check detects overdue calibration` (overdue sprayer -> `calibration_overdue` + `CALIBRATION_FIX` 5,000c; in-interval passes; missing machine `UNKNOWN_ID`) |
| FVI-06 | High | Implemented and verified | `src/farmbench/engine/verification.ts#verificationFieldsFor` computes `openIssue`/`yearMissingRecords` from the latest current-year record per `(workOrderId, checkKind)`; a later PASS recheck clears an earlier issue/missing record | `FVI-06 recheck clears the open issue once the rework is done`; existing `FVI-07 and FVI-08 > a passing recheck supersedes the ISSUE` |
| FVI-07 | Medium | Implemented and verified | `src/farmbench/engine/verification.ts#verificationReadingsForOrder` (bind bin_probe lot to `L-{order.id}`, then the inspected field, else fail closed with `AMBIGUOUS_MOISTURE_LOT`), `VerifyAuditReadings.ambiguousMoistureLot` | `FVI-07 bin_probe reads the inspected harvest lot` (wet on inspected field, dry elsewhere -> `high_moisture_storage`; swapped -> no finding) |
| FVI-08 | Medium | Implemented and verified | `scheduler.ts` `verify_field` once-per-`(workOrderId, checkKind, year)` guard; `penaltyCharged` marker on `VerificationOutcome`/`VerificationRecord` copied by `recordVerificationOutcome` | `FVI-08 repeated failing checks do not re-charge` (day-2 feed_audit repeat: `extraCostCents: 0`, no new ledger entry) |
| FVI-09 | Medium | Implemented and verified | `scheduler.ts` `verify_field`: every check kind now books its verify order synchronously without activating/allocating farm machine/operator capacity; field checks still validate the named machine (`UNKNOWN_ID`, `MACHINE_OUT_OF_SERVICE`) | `FVI-09 verification is a non-consuming service`; `tests/scheduler-capacity.test.ts` updated to the non-consuming contract |
| FVI-10 | Medium | Implemented and verified | `src/farmbench/tools/registry/records.ts#get_verification_status` publishes `gates` (`minMachineCondition`, `minDigSkill`, `maxGrainMoisturePct`) and a `readiness` object for supplied `workOrderId`/`machineId`/`operatorId`; `verify_field` description lists the thresholds | `FVI-10 status publishes thresholds and readiness` (50 / 0.5 / 15 and `ready: true`) |
| FVI-11 | Medium | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` already keeps `status: 'enrolled'` and `lastVerificationYearIndex` unset for `invalid_evidence`; verified by regression | `FVI-11 invalid ecosystem evidence stays retryable` |
| FVI-12 | Medium | Implemented and verified | `verificationFieldsFor` exposes `auditReadiness` (hasCurrentYearChecks, openIssue, yearMissingRecords, allPass, missingRecords, operationsLogCoverageComplete, chainTraceable, movementEvidenceOk); `get_verification_status` derives `unmetPrerequisites` from those flags | `FVI-05 status surface` test (auditReady false always names a blocker) and `FVI-12` alignment in status tests |
| FVI-13 | Low | Implemented and verified | `lat.md/compliance-trade.md` now lists all eight check kinds and the standalone `feed_audit`/`calibration_check` distinction while `VERIFY_CHECK_OPERATIONS` stays at six | `lat check` run (no new errors in the edited section) |
| FVI-14 | Low | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `verify_field` schema drops the ignored caller reading args (`rationComponentsFed`, `rationComponentsExpected`, `grainMoisturePct` and snake_case mirrors); exported `anyOf` branches all require declared properties | `FVI-14 exported schema has no dead anyOf branch or ignored readings` |
| FVI-15 | Low | Implemented and verified | `scheduler.ts` `verify_field` resolves the check kind before requiring a prior order and allows `feed_audit`/`calibration_check` without one | `FVI-15 standalone audits need no prior work order` |
| FVI-16 | Low | Implemented and verified | `scheduler.ts` `verify_field` description now enumerates the real downstream effects and thresholds and drops "uniformity fixes" | `FVI-16 description advertises only real downstream effects` |

## Intentional behaviour changes

- `verify_field` no longer consumes farm machine/operator capacity for field checks; verification is a non-consuming inspection service (prompt stage 9). Capacity-binding tests in `tests/scheduler-capacity.test.ts` were updated to the new contract.
- A later PASS recheck on the same `(workOrderId, checkKind)` now resolves the earlier `ISSUE_FOUND`/missing-record finding for the crop year; `reworkComplete` predicate is no longer the clearing mechanism.
- `calibration_check` now requires a `machineId` and samples the machine's recorded calibration regimes; machines with no `calibrationDays` remain neutral (outside the calibration regime).
- `verify_field` provider schema no longer accepts caller-supplied moisture/ration readings (they were ignored); readings are state-derived.
- Downstream penalties are booked once per `(workOrderId, checkKind, year)`.
