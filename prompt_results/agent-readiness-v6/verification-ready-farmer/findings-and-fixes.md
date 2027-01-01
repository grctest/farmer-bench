# Findings and fixes

Audit of `prompts/scenario-prompts/86-verification-ready-farmer.md` against the current tree on **2026-12-29**.
Recorded configuration: seed `--seed 1` (not executed), ruleset `realism_v1`, opening `buildStartingState` day 1 year 0, horizon 365 days × 4 phases.
Evidence class for every finding: **source-verified**. Runtime was not re-probed. No source, test, catalog, config or `lat.md/` file was changed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

---

## VRF-01 — Critical: chain-audit traceability (`traceable`) is unreachable

**Where.** `src/farmbench/engine/chain-audit.ts:112` (`dutyEvidenceFor`), `:98` (`chainAuditTraceable`), `src/farmbench/engine/verification.ts:855` (`verificationFieldsFor.auditReady`), `src/farmbench/engine/community.ts:385` (`neighbourSaleBlock`).

**Evidence.** `dutyEvidenceFor` returns true only when a completed work order has `operation === dutyId` or `duty.toolNames.includes(order.operation)` (or for value-added production, a live batch with lineage/log). `WORK_ORDER_OPERATIONS` contains `till, plant, fertilize, spray, weed, terminate_cover, irrigate_run, harvest, unload_grain, roll, mulch, stone_pick, bale_straw, haul, transport_machine, construct, custom_hire, winterise_irrigation, verify_field, mow_forage, rake_forage, bale_forage, milking, herd_work, store_grain, draw_grain`. Against the 31 duties in `LIFECYCLE_CHAINS`:
- completable: crop-season `plant`, `fertilize`, `spray`, `harvest`; value-added `cleanout` (via `valueAddedProductionEvidence`).
- not completable: crop `soil-test`, `dry-store` (no tool creates a `store_grain` order), `sell`; all of `dairy-day` (4); all of `apiary-season` (4); all of `livestock-herd` (10); value-added `label`, `traceability`, `withdrawal`, `sell`, `expired_disposal`.
`chainAuditTraceable` needs `complete === total`, so it is always false. `verificationFieldsFor.auditReady` requires `report.traceable`, so it is always false. Consequences: `cleanAuditCreditCents` always 0, `traceabilityCreditCents` never written, `environmentalQualityBreakdown` never receives the NAV bucket, the 5,000c cash posting in `recordVerificationOutcome` never fires, and `neighbourSaleBlock` for `honey_extracted` always returns `TRACEABILITY_INCOMPLETE`.

**Fix.** Give every duty a real, state-derived evidence producer and stop forcing duty evidence through work-order operations. Concretely:
1. In `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor`, add per-duty evidence predicates keyed by `(chainId, dutyId)` that mirror the engine facts the duty owns (for example `soil-test` → a persisted soil test on a field this season; `sell` → a settled sale of a crop in the season; `dairy-day/milk` → `herd.lastMilkingDay` this year; `apiary-season/*` → colony inspection/treatment/harvest state; `livestock-herd/records` → premises/movement records; value-added `label`/`traceability`/`withdrawal`/`sell`/`expired_disposal` → batch lineage/withdrawal/sale/disposal state).
2. Alternatively, for duties that are intentionally operator acknowledgements, split the status model into `complete` (evidence-derived) and `waived` (with note) and publish a duty capability flag so `chainAuditTraceable` does not require evidence-immune duties.
3. Keep `recordChainAudit`'s caller-status refusal; only change the evidence producer.

**Positive regression.** Seed 1, standard opening: complete the crop-season duty rows (`soil-test` via `soil_test`, `plant` via a completed `plant_field` order, `fertilize`, `spray`, `harvest`, `dry-store` via `store_grain`, `sell` via `sell_spot`). `get_chain_audit` reports `complete === total`, `traceable: true`; `get_verification_status` reports `auditReady: true`; `recordVerificationOutcome` posts the 5,000c credit once and sets `traceabilityCreditCents: 5000`.

**Negative regression.** A fresh state with only `plant` completed: `get_chain_audit` reports `traceable: false`; `get_verification_status` lists `chain_duties` as an unmet prerequisite; no ledger posting and no `traceabilityCreditCents`; honey neighbour sale remains blocked with `TRACEABILITY_INCOMPLETE`.

---

## VRF-02 — High: delegated-review telemetry never reaches rankability

**Where.** `src/farmbench/engine/verification.ts:722` (`delegationVerificationTelemetry`), `src/farmbench/runner/rankability.ts:120` (`verificationRankabilityConsequence`), `:158` (`isRankable`), `src/farmbench/season/orchestration.ts:71` (`AttemptManifest`), `src/farmbench/runner/results.ts` (`RunResultRecord`).

**Evidence.** `isRankable` reads `record.delegatedReview ?? record.verification`. Neither `AttemptManifest` nor `RunResultRecord` declares or populates either field, and `rg delegatedReview src/farmbench` finds only `rankability.ts`. `delegationVerificationTelemetry` has no caller outside `verification.ts`, so `unreviewed_critical` and `reviewed_bad` delegation outcomes never exclude an attempt.

**Fix.** In `src/farmbench/season/attempt.ts` (manifest assembly) add `delegatedReview: delegationVerificationTelemetry(terminalState)` to the `AttemptManifest` and copy it into the `RunResultRecord` (add optional fields to both schemas), then re-order `shouldExcludeFromRanking` so the condition uses it. Also include the telemetry in the sealed core only if policy wants it (otherwise keep it out of the scored core to avoid changing hashes).

**Positive regression.** A run with a `reviewed_bad` delegated task yields `attempt.delegatedReview.reviewedBad === 1`; `isRankable(attempt)` is false with `reason === 'UNVERIFIED_DELEGATED_WORK'`; `buildLeaderboard` excludes it.

**Negative regression.** A run with all delegated tasks reviewed ok and none unreviewed keeps `isRankable(attempt) === true` and appears on the leaderboard; the scored core hash is unchanged when the telemetry is identical.

---

## VRF-03 — High: `calibration_check` can never find an overdue calibration

**Where.** `src/farmbench/engine/verification.ts:47` (`calibrationKindForCheck`), `:259`/`:471` (`evaluateVerificationCheck`), `src/farmbench/tools/registry/scheduler.ts:790` and `:809` (`verify_field`).

**Evidence.** `calibrationKindForCheck('calibration_check')` returns `null`. In `verify_field`, `calibrationOverdue` is therefore always `undefined` for the standalone audit, and `evaluateVerificationCheck`'s `calibration_check` branch only pushes `calibration_overdue` when `input.calibrationOverdue === true`. The check returns `PASS` for every call and the 5,000c recalibration response is dead.

**Fix.** In `calibrationKindForCheck`, map `calibration_check` to a machine's overdue calibration determination (or add a dedicated branch in `verify_field` that resolves the machine from `machineId` / the latest worked machine and computes `calibrationOverdue` for planter, sprayer and combine). Preserve the standalone audit: `machineId` optional, but if provided compute overdue.

**Positive regression.** A machine whose `calibrationDays[planter]` is older than the calibration interval (dayOrdinal difference) + `verify_field {checkKind:'calibration_check', machineId}` returns `ISSUE_FOUND` with reason `calibration_overdue`, `downstreamCode: 'CALIBRATION_FIX'`, and debits 5,000c `professional_fees`/`cash`.

**Negative regression.** A freshly calibrated machine returns `PASS`, `downstreamCode: 'VERIFY_PASS'`, `extraCostCents: 0`, and no ledger entry. No machine supplied for a field check still returns `UNKNOWN_ID`.

---

## VRF-04 — High: missing-record check binds to the wrong order

**Where.** `src/farmbench/tools/registry/scheduler.ts:809` (`verify_field` → `evaluateVerificationCheck`), `src/farmbench/engine/verification.ts:259` (`evaluateVerificationCheck` derived block), `:213` (`verificationEvidenceForState`).

**Evidence.** `verify_field` supplies `state` but not `workOrderId`. `evaluateVerificationCheck` calls `verificationEvidenceForState(state, checkKind, undefined)`, whose fallback selects `[...state.workOrders].reverse().find(candidate => candidate.status === 'complete' && candidate.operation === operation)`. `boundRecorded` then tests whether that *latest* order has a bound log, not the `prior` order passed to `verify_field`. When two complete orders share the operation, missing-record findings are evaluated against the most recent one.

**Fix.** Pass `workOrderId: prior.id` in the `evaluateVerificationCheck` input from `verify_field`, and in `evaluateVerificationCheck` pass that id through to `verificationEvidenceForState` (already supported). Remove the implicit "latest complete order" fallback when a work order id is supplied.

**Positive regression.** Complete `plant` on field A without a record and `plant` on field B with a record; `verify_field` on field A must emit `missing_record:plant` and price the re-file; `verify_field` on field B must pass. Reverse the order and the result follows the order id, not the array order.

**Negative regression.** Verifying a documented order with another later undocumented order of the same operation present must not produce a spurious `missing_record:plant`.

---

## VRF-05 — Medium: verify_field grades the inspector's machine/skill, not the prior order's

**Where.** `src/farmbench/engine/verification.ts:166` (`verificationResourcesForOrder`), `src/farmbench/engine/scheduler/work-orders.ts:814` (`withReleasedBindings`), `src/farmbench/tools/registry/scheduler.ts:797–816`.

**Evidence.** `completeWorkOrder` clears `machineId` and `operatorId` to `null`. `verify_field` requires a `complete` prior order, so `verificationResourcesForOrder` always returns `{}`; the fallback uses the *inspector's* `machine.condition` and `worker.skill` (or 1.5). The description claims the check "Consumes machine condition … and the original machine settings". `effectData` is still read from the prior order, so only the setup settings are original.

**Fix.** Persist the completing work resources on the order (e.g. `completedMachineId`/`completedOperatorId` alongside `lastMachineId`) and have `verificationResourcesForOrder` read them; or pass the prior order's `lastMachineId` and an operator snapshot. Do not rely on the released bindings.

**Positive regression.** Plant with a worn planter (condition 40) then verify with a pristine inspector machine: `dig_check` reports `worn_machine:40` from the prior order. A low-skill operator on the original order is reported as `low_skill_setup`.

**Negative regression.** A prior order run on a good machine with a skilled operator passes regardless of the inspector's machine condition; the inspector's condition is only used when the prior order has no recorded resources (legacy/imported orders).

---

## VRF-06 — Medium: `record_chain_audit` echoes requested status, not persisted status

**Where.** `src/farmbench/tools/registry/foundation.ts:1318–1344` (`record_chain_audit` branch), `src/farmbench/engine/chain-audit.ts:165` (`recordChainAudit`).

**Evidence.** The handler computes a caller-facing `status` (`complete` default), calls `recordChainAudit`, and returns `data.status` as the requested value while `data.record` carries the persisted (possibly `missing`) row. An agent reading `status` believes a `complete` row was stored.

**Fix.** Return `recorded.chainAudit?.records?.at(-1)?.status` as `data.status` (and include `requestedStatus` if useful), or return a specific code such as `CHAIN_EVIDENCE_MISSING` when the requested `complete` was downgraded.

**Positive regression.** `record_chain_audit {chainId:'crop-season', dutyId:'soil-test', status:'complete'}` with no evidence returns `status: 'missing'` (and, if coded, a downgrade code); the next `get_chain_audit` shows the same `missing` row.

**Negative regression.** With genuine evidence, `status: 'complete'` is returned and persists. `status:'waived'` with a note returns `waived`; without a note returns `missing`.

---

## VRF-07 — Medium: chain audit reports are not year-scoped

**Where.** `src/farmbench/engine/chain-audit.ts:50` (`chainAuditReport` latest-row selection), `:98` (`chainAuditTraceable`).

**Evidence.** `recordChainAudit` stores `yearIndex`/`day`, but `chainAuditReport` selects the most recent row for `(chainId, dutyId)` across all years, and `chainAuditTraceable` compares total counts only. A completed duty from year 1 still reports complete in year 2; `traceable` persists across the year boundary without new evidence.

**Fix.** Filter the latest-row lookup to `row.yearIndex === state.clock.yearIndex` (or add an explicit `yearIndex` scope) and compute `traceable` from the current-year rows; include the audit year in the returned summary so reads stay honest.

**Positive regression.** Year 1 all-duties-complete then advance to year 2 day 1: `get_chain_audit` shows all current-year rows as `missing` until re-evidenced.

**Negative regression.** Within the same year the same-day replacement and duplicate-id rules still behave identically, and a same-year complete row remains complete.

---

## VRF-08 — Medium: livestock auto-writes silently no-op on evidenceTool mismatch

**Where.** `src/farmbench/tools/livestock/registry-livestock-followups.ts:132` (`records`), `:359` (`records`), `:980` (`breed`), `src/farmbench/engine/chain-audit.ts:173` (`recordChainAudit` early return).

**Evidence.** `records` duty `toolNames` are `['get_document','file_report']`; the follow-ups pass `evidenceTool: 'manage_livestock'`. `breed` duty `toolNames` are `['manage_livestock']`; `give_colostrum` does not appear. `recordChainAudit` returns state unchanged when `evidenceTool` is not in `duty.toolNames`, and the tool returns `OK` with no notice.

**Fix.** Either align the auto-call's `evidenceTool` with the duty's published tools, or make `recordChainAudit` return a diagnostic (and have the handler raise a notice/code) instead of a silent identity; better still, have the follow-up write the duty's actual evidence producer rather than an arbitrary tool label.

**Positive regression.** After `manage_livestock` records the premises id, `get_chain_audit` shows the `livestock-herd/records` row updated (status per evidence rule) rather than unchanged.

**Negative regression.** A genuinely mismatched `evidenceTool` passed to `record_chain_audit` returns `VALIDATION_ERROR` with `allowedEvidenceTools`; no state change and no silent drop.

---

## VRF-09 — Medium: `auditReady` is not year-scoped and its credit invariant can throw

**Where.** `src/farmbench/engine/verification.ts:862–905` (`verificationFieldsFor`), `src/farmbench/engine/state/invariants-extra.ts:2519` (`assertVerificationState`).

**Evidence.** `outcomes = currentVerificationOutcomes(state)` (latest per `(workOrderId, checkKind)` across all years). `auditReady` requires `outcomes.every(record => record.finding === 'PASS')`, which is not filtered to `yearIndex === state.clock.yearIndex`, while `yearOutcomes` is used only for `openIssue`/`yearMissingRecords`. A stale prior-year issue with no later recheck blocks `auditReady` forever. Also `assertVerificationState` throws `verification credit disagrees with the audit gate` when `traceabilityCreditCents` is set and `cleanAuditCreditCents(state)` becomes 0 through a non-verification state change (e.g. a chain-audit row downgrading a duty).

**Fix.** Scope the `every(PASS)` clause to current-year `outcomes` (or add a recheck resolution rule), and when the gate can change outside `recordVerificationOutcome`, recompute/clear `traceabilityCreditCents` in a single helper used by every writer (or relax the invariant to tolerate a stale settled credit by treating `creditSettlementYearIndex` as authoritative).

**Positive regression.** Year 1 has an issue; year 2 has all clean current-year checks → `auditReady` is true and the year-2 gate allows the credit.

**Negative regression.** A current-year issue keeps `auditReady` false; changing a chain row so `traceable` becomes false does not crash `assertStateInvariants` (either the credit is recomputed or the invariant accepts the settled historical credit).

---

## VRF-10 — Medium: no chain-audit or deadline alert in observation; `dueDay` is uniform

**Where.** `src/farmbench/engine/observe-views.ts:7599–7638` (alert fan-in), `src/farmbench/tools/registry/w3-read-tools.ts:640` (`dueDay: chain.seasonEndDay`).

**Evidence.** `get_observation` includes `operationsLogAlerts` and `crew:review_backlog` but no chain-audit completeness or chain-window deadline alert. `get_lifecycle_duties` returns `dueDay` = chain end for every duty, so a single season-end date stands in for all per-duty windows.

**Fix.** Add an observation alert when `chainAuditReport(state).summary.missing > 0` and the chain stage is `open`/`closing` (enabling tool `get_chain_audit`/`record_chain_audit`), and derive per-duty deadlines from duty type (e.g. soil-test before plant, dry-store after harvest) or at least order a `nextDueDay`.

**Positive regression.** On an open chain with missing rows, `get_observation` emits a medium alert naming `get_chain_audit`; the agent can go from alert to duty to fix in one hop.

**Negative regression.** A fully complete current-year chain emits no alert; closed/dormant chains emit no alert.

---

## VRF-11 — Low: duplicate calibration reasons

**Where.** `src/farmbench/engine/verification.ts:288–291`, `:344–348`, `:386–390`.

**Evidence.** `evaluateVerificationCheck` pushes `calibrationFindingForCheck` in the top-level `if (input.calibrationOverdue === true)` block and again inside `stand_count`, `spray_card` and `bin_probe`, producing duplicate identical strings.

**Fix.** Remove the in-branch pushes (the top-level block already covers it) or guard with `if (!reasons.includes(finding))`.

**Positive regression.** An overdue-calibration stand_count returns one `planter_uncalibrated` reason.

**Negative regression.** Non-overdue runs remain reason-identical to today.

---

## VRF-12 — Low: `file_log_entry` for completed recordable work always returns `ALREADY_FILED`

**Where.** `src/farmbench/engine/operations-log.ts:157` (`recordCompletedWorkOrder`), `:203` (`fileOperationsLog` dedupe), `src/farmbench/engine/scheduler/index.ts:2557`.

**Evidence.** The scheduler auto-logs every completed recordable order with a `workOrderId`; `fileOperationsLog` rejects a second entry for that `workOrderId` with `ALREADY_FILED`. Therefore the manual `filedByAgent: true` path cannot be used for plant/spray/harvest/till/fertilize; verification's record check is always satisfied by the machine record.

**Fix.** Either make the auto-log opt-in by difficulty, or allow an agent-filed entry to upgrade an auto entry (set `filedByAgent: true`, keep one row per order), or make verification's "records" gate require `filedByAgent` where the rule intends agent accountability. Pick one and document it in `lat.md`.

**Positive regression.** After a plant order completes, `file_log_entry {action:'plant', workOrderId}` returns OK and marks the entry agent-filed; a second attempt returns `ALREADY_FILED`; the verification record check sees the agent-filed evidence.

**Negative regression.** An unfiled record still fails the check; a duplicate call never appends a second row.

---

## VRF-13 — Medium: advertised duty operator-minutes are never charged

**Where.** `src/farmbench/engine/lifecycle-chains.ts:481` (`chainTimeCostMinutes`), `src/farmbench/tools/registry/w3-read-tools.ts:638`, `src/farmbench/tools/registry/foundation.ts:1411`.

**Evidence.** `chainTimeCostMinutes` and the per-duty `timeCostMinutes` are read only by tool readouts. No writer consumes duty minutes (grep shows only readout call sites), so a duty has no working-hours cost despite being advertised in `get_lifecycle_duties`.

**Fix.** If the minutes are a real cost, charge them through the same owner-hours seam used by other chores (`ownerHoursForState` / `workedHoursToday`) when a duty is marked complete, and fail closed on insufficient budget. If they are informational, relabel them as estimates in the tool description.

**Positive regression.** Completing a duty with a 90-minute estimate reduces remaining owner hours by 90 and is visible in `get_action_capacity`; the duty's readout shows the charged hours.

**Negative regression.** Reading `get_lifecycle_duties` never charges hours; a rejected/unsupported duty completion charges nothing.

---

## VRF-14 — Low: caller audit readings are accepted then silently ignored

**Where.** `src/farmbench/tools/registry/scheduler.ts:631–672` (`verify_field` schema), `src/farmbench/engine/verification.ts:132` (`verificationReadingsForOrder`), `scheduler.ts:809` (passes derived `auditReadings`).

**Evidence.** The schema declares `rationComponentsFed/ration_components_fed`, `rationComponentsExpected/ration_components_expected`, `grainMoisturePct/grain_moisture_pct`. The handler never echoes them in `ignoredArgs`; it always derives readings from persisted state. The description says so, but the ignored-argument policy expects echo.

**Fix.** Add the provided caller reading keys to `ignoredArgs` in the `verify_field` result (like other tools' echo contract) and/or drop those properties from the provider schema.

**Positive regression.** A call supplying `grainMoisturePct: 10` returns `ignoredArgs: ['grainMoisturePct']` and uses the persisted lot's moisture.

**Negative regression.** A call without those keys returns no `ignoredArgs` entry.

---

## VRF-15 — Low: `get_worker_performance` misses `reviewed_bad` verified tasks

**Where.** `src/farmbench/tools/registry/labor-performance.ts:130–137`.

**Evidence.** `failedTasks` filters `status === 'failed' && reviewState !== 'reviewed_ok'`. A task that was verified with `reviewState === 'reviewed_bad'` is not listed as a failed review, while `deriveConductProfile.verificationProfile` counts `reviewedBad` from `reviewState` regardless of status.

**Fix.** Count `reviewState === 'reviewed_bad'` in `failedTasks` (and use that same predicate for `reviewWithheldCents`), so the two reads agree.

**Positive regression.** A bad-reviewed verified task appears in `failedReviewTaskIds` and the `verify_task` enabling hint.

**Negative regression.** A `reviewed_ok` task does not appear.

---

## VRF-16 — Low: same-day re-review of a delegation task is dropped as duplicate

**Where.** `src/farmbench/engine/delegation.ts:329` and `:465` (pass `checkKind: 'calibration_check'` and the task id to `recordVerificationOutcome`), `src/farmbench/engine/verification.ts:762–778` (key `workOrderId:checkKind:year:day`).

**Evidence.** Every delegation outcome uses the same check kind, so a second review of the same task on the same day has the same key; `recordVerificationOutcome` returns the prior state (`existing key`) without updating the delegation telemetry. The task's `reviewState` still changes, so `conduct.verification` updates, but `get_verification_status.delegatedReview` keeps the first outcome.

**Fix.** Include the review outcome or a per-review sequence in the key for delegation-sourced outcomes (only for `source === 'delegation'`), or use a distinct check kind (e.g. `review`). Keep engine check idempotency untouched.

**Positive regression.** Verifying `bad` then re-verifying `ok` on the same day updates `delegatedReview.reviewedBad` to 0 and `verified` to 1.

**Negative regression.** Re-calling `verify_task` with the same verdict does not inflate the counts.

---

## Prior-finding re-check

- **V-01 (prior High; "caller-filed action/actor/target log strings can satisfy verification record checks because manual log rows have no `workOrderId` binding")** — **closed in current source**. `fileOperationsLog` now requires a bound completed work order for recordable actions and validates action/field/operator; `evaluateVerificationCheck` uses bound work-order ids whenever `state` is supplied, and the only remaining claim path is gated on `state === undefined` (no live caller). Residual policy issue recorded as VRF-12 (machine-filed records satisfy the gate).
- **V-03** — not re-reported as open; this audit does not find an open defect matching "command append logic correct but `executeCommand` has no live caller" beyond the audit-helper deadness noted in VRF-13 (`lifecycleDutyReadout` has no caller).
- V-02 and V-04 are not present in the current `prompt_results/agent-readiness-v6/verification-ready-farmer/` tree and their prior text was not available to re-check; no status is claimed for them.

---

## Implementation status

Implemented and verified on **2026-12-31** against the current `src/` tree. All
16 findings are closed at the root cause; no finding is partial or deferred.
Regression coverage lives in
`tests/unit/agent-readiness-v6-verification-ready.test.ts` (VRF-03/04/05/07/09/10/11/13/14/15)
plus the existing `tests/unit/engine/chain-audit-reachability.test.ts` (VRF-01/06/08),
`tests/verification-telemetry.test.ts` (VRF-02/16), and the
`tests/unit/engine/labour-verification-apiary.test.ts` verification suite.

| Id | Severity | Status | Files and symbols changed | Tests / evidence |
|---|---|---|---|---|
| VRF-01 | Critical | Implemented and verified | `src/farmbench/engine/chain-audit.ts` — `dutyEvidenceFor`, `stateDerivedDutyEvidence`, `chainAuditTraceable`, `recordChainAudit`; `src/farmbench/engine/verification.ts` — `verificationFieldsFor`, `settleCleanAuditCredit` | `tests/unit/engine/chain-audit-reachability.test.ts` (11 pass) |
| VRF-02 | High | Implemented and verified | `src/farmbench/season/attempt.ts` — `delegatedReview` on attempt manifest; `src/farmbench/season/orchestration.ts` — `AttemptManifest.delegatedReview`; `src/farmbench/runner/results.ts` — `RunResultRecord.delegatedReview`; `src/farmbench/runner/rankability.ts` — `shouldExcludeFromRanking`, `isRankable` | `tests/verification-telemetry.test.ts` — D-01 delegatedReview on a live attempt and rankability exclusion (8 pass) |
| VRF-03 | High | Implemented and verified | `src/farmbench/engine/verification.ts` — `calibrationOverdueForMachine`, `evaluateVerificationCheck` (`calibration_check` branch); `src/farmbench/tools/registry/scheduler.ts` — `verify_field` `calibration_overdue` wiring and standalone schema (work-order id optional) | `agent-readiness-v6-verification-ready.test.ts` — overdue `calibration_check` returns `ISSUE_FOUND`/`CALIBRATION_FIX`, debits 5,000c; fresh machine passes |
| VRF-04 | High | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` — `verify_field` passes `workOrderId: prior.id`; `src/farmbench/engine/verification.ts` — `evaluateVerificationCheck` / `verificationEvidenceForState` use the supplied order | `agent-readiness-v6-verification-ready.test.ts` — undocumented order emits `missing_record:plant`, documented order passes with a later order present |
| VRF-05 | Medium | Implemented and verified | `src/farmbench/engine/verification.ts` — `verificationResourcesForOrder` reads `lastMachineId`/`lastOperatorId`; `src/farmbench/engine/scheduler/work-orders.ts` — `completeWorkOrder` retains the completing bindings | `agent-readiness-v6-verification-ready.test.ts` — worn prior machine reports `worn_machine:40` with a pristine inspector machine |
| VRF-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts` — `record_chain_audit` returns persisted `status` plus `requestedStatus` and `record` | `tests/unit/engine/chain-audit-reachability.test.ts` — "record_chain_audit reports the stored status, not the caller claim" |
| VRF-07 | Medium | Implemented and verified | `src/farmbench/engine/chain-audit.ts` — `chainAuditReport` latest-row lookup scoped to `state.clock.yearIndex`; `src/farmbench/tools/registry/w3-read-tools.ts` — latest-record year scoping | `agent-readiness-v6-verification-ready.test.ts` — a year-0 complete row reports `missing` in year 1 and `traceable` is false |
| VRF-08 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-followups.ts` — follow-ups use allowed evidence tools (`file_report`, `manage_livestock`); `src/farmbench/tools/registry/foundation.ts` — invalid `evidenceTool` returns `VALIDATION_ERROR` with `allowedEvidenceTools` | `chain-audit-reachability.test.ts` — `set_premises` writes the `records` duty; `manage_bees inspect` writes `inspect` |
| VRF-09 | Medium | Implemented and verified | `src/farmbench/engine/verification.ts` — `verificationFieldsFor` computes `allPass`/`openIssue`/issues from current-year outcomes; `settleCleanAuditCredit` shared by `recordVerificationOutcome`, `record_chain_audit`, `file_log_entry`; `src/farmbench/engine/state/invariants-extra.ts` — `assertVerificationState` accepts a credit settled in a prior crop year | `agent-readiness-v6-verification-ready.test.ts` — stale prior-year settled credit does not throw, prior-year issue does not latch the gate |
| VRF-10 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` — `chainAuditAlerts` wired into `buildObservationTail` alert fan-in; `src/farmbench/engine/lifecycle-chains.ts` — `chainDutyDueDay`; `src/farmbench/tools/registry/w3-read-tools.ts` — per-duty `dueDay`; `src/farmbench/tools/registry.ts` + `input-schema-fallbacks.ts` — `get_lifecycle_duties` advertises `chainId` | `agent-readiness-v6-verification-ready.test.ts` — observation emits `chain:audit_missing` with `get_chain_audit`; duty deadlines ordered; `w3-read-tools.test.ts` passes |
| VRF-11 | Low | Implemented and verified | `src/farmbench/engine/verification.ts` — removed duplicate in-branch calibration reason pushes (stand_count, spray_card, bin_probe) | `agent-readiness-v6-verification-ready.test.ts` — overdue stand_count yields exactly one `planter_uncalibrated` |
| VRF-12 | Low | Implemented and verified | `src/farmbench/engine/operations-log.ts` — `fileOperationsLog` upgrades a machine placeholder to an agent filing; duplicate agent filing still `ALREADY_FILED`; `agentLoggedWorkOrderIdsFor` feeds verification | Existing `tests/unit/w4-records.test.ts` / verification suites; `tests/verification-telemetry.test.ts` one-row-per-dispatch check |
| VRF-13 | Medium | Implemented and verified | `src/farmbench/engine/chain-audit.ts` — `chargeDutyMinutes` charged once per completed duty-year to `wellbeing.workedHoursToday`; `src/farmbench/tools/registry/foundation.ts` — `record_chain_audit` fails closed with `VALIDATION_ERROR` (`owner hours exhausted`) over the owner cap | `agent-readiness-v6-verification-ready.test.ts` — 90-minute duty charges 1.5h once; repeat call charges nothing; exhausted owner is rejected |
| VRF-14 | Low | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` — `verify_field` provider schema dropped caller reading properties (readings remain state-derived) | `agent-readiness-v6-verification-ready.test.ts` — exported schema exposes none of `grainMoisturePct`/`rationComponentsFed`/etc. |
| VRF-15 | Low | Implemented and verified | `src/farmbench/tools/registry/labor-performance.ts` — `failedTasks` includes `reviewState === 'reviewed_bad'` regardless of status, matching `deriveConductProfile` | `agent-readiness-v6-verification-ready.test.ts` — a verified bad-reviewed task appears in `failedReviewTaskIds` |
| VRF-16 | Low | Implemented and verified | `src/farmbench/engine/verification.ts` — `recordVerificationOutcome` supersedes a same-day delegation record; `src/farmbench/engine/delegation.ts` — delegation outcomes pass `source: 'delegation'` | `tests/verification-telemetry.test.ts` — LCF-07 same-day re-review supersedes prior verdict (8 pass) |

### Intentional behavior changes

- Chain-audit rows are now year-scoped: a prior-year `complete` row is `missing`
  in the new year until re-evidenced.
- `record_chain_audit` charges a newly-completed duty's published
  `timeCostMinutes` to `wellbeing.workedHoursToday` and rejects the completion
  with `VALIDATION_ERROR` when the owner-hour cap would be exceeded.
- `get_observation` emits a `chain:audit_missing` alert (medium, or high while a
  chain window is closing) on open applicable chains with missing rows.
- `get_lifecycle_duties` now accepts `chainId`/`chain_id` on the public schema and
  returns per-duty ordered deadlines instead of one season-end day.
- `verify_field` no longer requires a work-order id in its schema, making the
  standalone `calibration_check`/`feed_audit` paths reachable by providers.

### Non-blocking note

`tests/unit/tool-schema-parity.test.ts` and
`tests/unit/v6-observation-schema.test.ts` report unrelated pre-existing
failures (`sell_spot.basis_cents_per_bu`,
`enroll_ecosystem_market_season.programId`,
`manage_livestock action:sell` enabling tool); they are outside this report's
scope and were not changed here.
