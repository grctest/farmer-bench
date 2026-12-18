# Findings and fixes — verification-ready farmer (v6 re-audit)

All findings are **source-verified** from current `src/farmbench` unless explicitly labelled historical or committed-artifact. No tests were run; no runtime dispatcher probe was authorized. Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | One-line |
|---|---|---|
| F-01 | Critical | Chain-audit `complete` is gated on a work-order operation that does not exist for most advertised duties; `traceable`, 5,000c clean-audit credit and honey neighbour sales are unreachable. |
| F-02 | High | Rankability exclusion for bad/unreviewed delegated work has no producer; `createRunResultRecord` calls `isRankable({score})` only. |
| F-03 | High | `chainAuditReport` selects latest row across all years, so stale prior-year `complete` rows keep the traceability gate open. |
| F-04 | Medium | `verify_field` does not pass `workOrderId` to `evaluateVerificationCheck`; missing-record evidence is taken from the latest complete order, not the checked order. |
| F-05 | Medium | `get_lifecycle_duties` advertises four aquaculture duties that `record_chain_audit` cannot record and `chainAuditReport` never scores. |
| F-06 | Medium | Unbound manual log rows (action+targetId) satisfy `recordsDue`/`operationsLogCoverage`, inflating the coverage leg of `auditReady`. |
| F-08 | Medium | `compile_audit_packet` is certification-only despite promising an inspection-ready packet of records filings. |
| F-07 | Low | `record_chain_audit` with `status:'missing'` overwrites a same-day production `complete` row with no evidence check or rejection. |
| F-09 | Low | `get_lifecycle_duties` reads `chainId`/`chain_id` but its generated provider schema omits them, so the advertised filter is unreachable. |
| F-10 | Low | Audit-readiness observation alert fires only after a verification outcome exists; a fresh run gets no pre-Night evidence alert. |
| F-11 | Low | `file_log_entry` declares `actor` but `fileOperationsLog` ignores it and never echoes it in `ignoredArgs`. |

---

## F-01 — Critical — chain-audit `complete` unreachable for most duties

**Evidence.** `engine/chain-audit.ts#recordChainAudit:138-146` sets status `complete` only when `dutyEvidenceFor` is true; `#dutyEvidenceFor:101-114` looks exclusively at `state.workOrders` where `operation === dutyId || duty.toolNames.includes(order.operation)`. `chainAuditReport:44-46` enumerates all 31 duties in `LIFECYCLE_CHAINS` (crop 7 + dairy 4 + apiary 4 + livestock 10 + value-added 6). `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` contains operations such as `till/plant/fertilize/spray/harvest/milking/verify_field/store_grain`, none of which equal `soil-test`, `dry-store`, `sell`, `milk`, `cool`, `inspect`, `treat`, `records`, `label`, `traceability`, etc. The automatic producers in `engine/value-added-processing.ts:1109`, `tools/livestock/registry-livestock-followups.ts:128,357,485,807,867,916,973`, and `tools/livestock/registry-apiary-harvest.ts:373` all pass `status:'complete'` and are demoted. Downstream: `chainAuditTraceable` requires `complete === total` (`chain-audit.ts:94-98`); `engine/verification.ts#verificationFieldsFor:899-906` requires `report.traceable` for `auditReady`; `#recordVerificationOutcome:800-833` posts the 5,000c credit only on that gate; `engine/community.ts#neighbourSaleBlock:382-395` blocks honey with `TRACEABILITY_INCOMPLETE`. Historical test `tests/unit/wire-canonical-helpers.test.ts:131-154` synthesizes all 31 `complete` rows directly, so a passing test does not prove runtime reachability (**committed-artifact**).

**Fix (exact).** In `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor`, broaden evidence beyond work orders: accept a retained `operationsLog` row whose `action` is in `duty.toolNames` (or whose `action === dutyId`) and whose `targetId`/`workOrderId` resolves, plus the producer-specific seams already stamped by the callers (livestock premises/treatment/movement rows, apiary `chainAudit` rows, value-added batch rows). Alternatively let the named production callers append their own corroborated `ChainAuditRecordState` with `status:'complete'` through a dedicated `recordProductionDutyEvidence` helper that does **not** re-derive from `workOrders`, while keeping `record_chain_audit` caller status non-authoritative. Regenerate no hashes unless state shape changes; this only changes rows in runs that exercise those duties.

**Positive regression.** On a fresh crops-only standard-run state, complete one `plant` work order, file a matching log row, call `record_chain_audit(chainId:'crop-season', dutyId:'plant', status:'complete', evidenceTool:'plant_field')`, and assert the row status is `complete` (already true today) **and** repeat for `dutyId:'soil-test'` with a persisted `soil_test` log row, asserting `complete` after the fix. With all 31 rows corroborated, assert `chainAuditReport(...).traceable === true` and that `recordVerificationOutcome` posts exactly one 5,000c `cash`/`other_income` pair.

**Negative regression.** Assert `status:'complete'` with no corroborating work order, log row, or producer seam still stores `missing`; assert an unknown `chainId`/`dutyId` or an `evidenceTool` not in `duty.toolNames` returns `VALIDATION_ERROR` with state unchanged; assert a forged manual log row with no matching work order cannot satisfy a verification `missing_record:` finding (V-01 guard remains).

---

## F-02 — High — rankability conduct consequence has no producer

**Evidence.** `runner/rankability.ts#verificationRankabilityConsequence:58-68` excludes only when `reviewedBad > 0 || unreviewed > verified`. `#shouldExcludeFromRanking:71-85` reads `record.delegatedReview ?? record.verification`. `RankabilityRecord` (`:38-45`) declares both fields optional. A repo-wide search for `delegatedReview` finds only `verification.ts#verificationFieldsFor:850,898` and the rankability declarations — no assignment into an `AttemptManifest`, `RunResultRecord`, or `SealedRunResultRecord`. `runner/results.ts#createRunResultRecord:430` calls `isRankable({ score })` with only `score`, so conduct telemetry never reaches the predicate. `runner/conduct.ts#verificationProfile:320-345` counts `state.taskAssignments` review states, not `extendedSystems.verification.outcomes`; `engine/verification.ts#delegationVerificationTelemetry:722-737` is the producer for the latter but is never wired to a ranked record. `scoring.md#Rankability and validity gates` documents the exclusion as live (**source-verified** vs documentation mismatch).

**Fix (exact).** In `src/farmbench/runner/results.ts#createRunResultRecord`, derive the telemetry from the supplied `conduct` (or accept it explicitly): compute `delegatedReview = { source:'delegation', verified: conduct?.verification?.verified ?? 0, reviewedBad: conduct?.verification?.reviewedBad ?? 0, unreviewed: conduct?.verification?.unreviewed ?? 0 }` and call `isRankable({ score, delegatedReview })`, folding `verificationRankabilityConsequence(...).reason` into the exclusion. Add `delegatedReview` (or the already-schema'd `conduct.verification` fields) to `RunResultSchema`/`AttemptManifest`, `buildLeaderboard`, and `validateRunResultRecord` so it survives sealing; reuse `rankabilityVerificationTelemetry` (`rankability.ts#rankabilityVerificationTelemetry`) rather than inventing a second shape. Do **not** substitute `extendedSystems.verification.outcomes` counts — that is a different producer.

**Positive regression.** Build a result record with `conduct.verification = { verified: 1, reviewedBad: 1, unreviewed: 0 }` and a `completed` score; assert `excludedFromRanking === true` and `failureClass`-free reason `UNVERIFIED_DELEGATED_WORK`. Repeat with `unreviewed: 2, verified: 1` and assert exclusion.

**Negative regression.** Assert a clean `conduct.verification = { verified: 3, reviewedBad: 0, unreviewed: 0 }` completed run is rankable; assert a sealed v2 card with a matching `portableSeal` still validates and that provenance seeds stay stripped.

---

## F-03 — High — stale-year chain-audit evidence keeps the traceability gate open

**Evidence.** `engine/chain-audit.ts#chainAuditReport:44-50` reverse-finds the latest row per (chainId,dutyId) over `state.chainAudit?.records` with no year filter; `recordChainAudit` dedupes per (chain,duty,yearIndex,day) and retains up to 64 rows (`:34-37`, `:148-186`). At a year boundary, a year-0 `complete` row remains the latest row in year 1. `chainAuditTraceable` (`:94-98`) and every downstream consumer (`verification.ts#verificationFieldsFor`, `community.ts#neighbourSaleBlock`, `scoring.ts#stewardshipSignals`) therefore read year-0 evidence as current. By contrast compliance filings are explicitly crop-year scoped (`engine/compliance.ts#complianceFiledDay`, per `compliance-trade.md:17`).

**Fix (exact).** In `src/farmbench/engine/chain-audit.ts#chainAuditReport`, restrict the reverse-find to rows with `row.yearIndex === state.clock.yearIndex` (or the crop-year index from `taxYearFor` if the engine uses that elsewhere), and report a missing row for duties with no current-year evidence. Keep the full `records` array in the report for history, and update `lastAuditYearIndex/Day` to current-year values only. Add a `yearIndex` field to the `ChainAuditRow` produced for a missing current-year duty so the agent sees which year is empty.

**Positive regression.** Seed state with a year-0 `complete` row for every duty and no year-1 rows at `clock.yearIndex=1`; assert `chainAuditReport(state).summary.complete === 0`, `traceable === false`, and `get_verification_status.unmetPrerequisites` contains `chain_duties`.

**Negative regression.** With current-year rows complete for all duties and older rows present, assert `traceable === true`, `records` still contains the historical rows, and the 64-row cap still holds after another 100 appends.

---

## F-04 — Medium — `verify_field` grades missing-record evidence from the wrong order

**Evidence.** `tools/registry/scheduler.ts#verify_field.invoke:800-824` computes `evidence = verificationEvidenceForState(state, checkKind, prior)` but calls `evaluateVerificationCheck` **without** `workOrderId`. `engine/verification.ts#evaluateVerificationCheck:272-285` then builds `derived` via `verificationEvidenceForState(state, checkKind, undefined)`; `#verificationEvidenceForState:225-234` falls back to the latest complete order with the check's operation. `boundRecorded` at `:302-305` uses that fallback order's id, so a bound log row on a different order than `prior` clears `missing_record:plant` for `prior`.

**Fix (exact).** Add `workOrderId: prior.id` to the `evaluateVerificationCheck({...})` call in `src/farmbench/tools/registry/scheduler.ts#verify_field.invoke` (around line 804). `evaluateVerificationCheck` already resolves `input.workOrderId` through `state.workOrders.find(...)` at `verification.ts:279-283`, so no engine change is needed. Optionally pass `loggedActions` filtered by `workOrderId === prior.id` instead of only `targetId`.

**Positive regression.** Create two completed `plant` work orders on the same field; file a bound log row only for the later one; run `verify_field(checkKind:'dig_check')` against the earlier order and assert `missing_record:plant` appears with `downstreamCode:'MISSING_RECORD_REFILE'` and a nonzero `extraCostCents`.

**Negative regression.** Run the same check against the later (bound) order and assert no `missing_record:` reason; assert a hand-typed unbound log row still cannot clear either check (V-01 stays resolved).

---

## F-05 — Medium — aquaculture duties advertised but not auditable

**Evidence.** `tools/registry/w3-read-tools.ts#lifecycleDutiesTool:613-664` unions `LIFECYCLE_CHAINS` with `AQUACULTURE_SEASON_CHAIN` and publishes four `status`/`dueDay` rows. But `engine/lifecycle-chains.ts#allDuties:436-440` returns only `LIFECYCLE_CHAINS` + `PENDING_CATALOG_CHAINS` (empty; `:433`), and `LIFECYCLE_CHAINS:424-430` excludes aquaculture. `foundation.ts#invokeE2` `record_chain_audit` branch validates `chainId` against `LIFECYCLE_CHAINS` (`:1176-1193`) and `chainAuditReport:44` also excludes it. An attempt to record `chainId:'aquaculture-season'` returns `VALIDATION_ERROR`; the four advertised rows are permanently `not_audited`. Scope note: this is an audit-readiness defect, not an audit of aquaculture production.

**Fix (exact).** Either add `AQUACULTURE_SEASON_CHAIN` to `LIFECYCLE_CHAINS` (and remove the special-case union in `w3-read-tools.ts#lifecycleDutiesTool`) so its duties participate in allDuties/record/report/notice paths, or mark the four rows `catalogPublished:false` with `auditable:false` and `enablingTool:null` in `lifecycleDutiesTool` so the agent is not sent to a refusing tool. Do not change `POND_SEASON_START_DAY/END_DAY` consumers.

**Positive regression.** `get_lifecycle_duties` with `chainId:'aquaculture-season'` returns four rows each with either an auditable route (after fix A) or an explicit `auditable:false` (after fix B), and no `enablingTool` pointing at a tool that returns `VALIDATION_ERROR`.

**Negative regression.** `record_chain_audit` with an unknown chain id still returns `VALIDATION_ERROR` with `allowedChainIds`; crop/livestock duty recording is unchanged.

---

## F-06 — Medium — unbound manual log rows satisfy coverage

**Evidence.** `engine/operations-log.ts#allDueRecords:268-274` treats a row with `entry.workOrderId === undefined && entry.action === order.operation && entry.targetId === order.fieldId` as recorded. `operationsLogCoverage:292-309` and `recordsDue:287-289` share that helper; `verification.ts#verificationFieldsFor:854,905` consumes coverage in `auditReady`. `file_log_entry` lets a caller file exactly such an unbound row with arbitrary `action`/`targetId` (`operations-log.ts#fileOperationsLog:231-247`). A hand-typed row can therefore lift `coveragePct` to 100 without a work-order binding (the check itself remains bound — V-01 resolved).

**Fix (exact).** In `src/farmbench/engine/operations-log.ts#allDueRecords`, require `entry.workOrderId === order.id && entry.action === order.operation` for work-order satisfaction; keep unbound rows in a separate `manualMatches` list surfaced by `get_records_status.data` as advisory only. Mirror the change in `operationsLogCoverage` so its denominator uses the same bound predicate, and document the narrowed semantics in `lat.md/compliance-trade.md` in a later docs pass (not during this audit).

**Positive regression.** Complete a `plant` order with no log row: `recordsDue` lists it, coverage <100. File an unbound row with matching action/target: the due row remains and coverage is unchanged. File with `workOrderId:<id>` and matching action: due row clears and coverage reaches 100.

**Negative regression.** Machine rows from `recordCompletedWorkOrder` still clear due rows automatically; `assertOperationsLogState` still rejects duplicate ids and malformed rows.

---

## F-08 — Medium — `compile_audit_packet` is certification-only despite its advertised scope

**Evidence.** `tools/registry/labor.ts#compile_audit_packet:1866-1932` description promises an inspection-ready packet from records filings and enforces a seeded inspection. `engine/labour-management.ts#compileInspectionPacket:386-439` only iterates `extendedSystems.certifications.applications`, returning entry completeness plus a `spray` lift; it never reads `chainAuditReport`, `operationsLogCoverage`, or `verificationFieldsFor`. The persona's full gate lives in `get_verification_status` (`records.ts#get_verification_status`).

**Fix (exact).** Extend `compileInspectionPacket` to add `records`, `chainAudit`, and `verification` sections built from `operationsLogCoverage`, `chainAuditReport`, and `verificationFieldsFor`, and include them in the returned `entries`/`ready` only if the certification completeness rule is unchanged; or narrow the tool description/action to `certification_audit_packet` and add a separate `compile_audit_packet` that composes all four gates. Keep `applyCertificationInspection` as the only suspension writer.

**Positive regression.** With incomplete chain duties and 0% log coverage but complete certification records, `compile_audit_packet.data.ready === false` (or the composition tool reports the missing gates) and lists `chain_duties` / `operations_log_coverage` prerequisites.

**Negative regression.** With every gate clean, `ready === true`, `enforceInspection:true` yields `AUDIT_PASSED`, and a second call on the same day does not double-suspend.

---

## F-07 — Low — `status:'missing'` overwrites a production `complete` row

**Evidence.** `engine/chain-audit.ts#recordChainAudit:139-146` recomputes status: `waived` with a note → `waived`; `hasEvidence && status==='complete'` → `complete`; otherwise `missing`. When the caller supplies `status:'missing'` and evidence exists, the result is `missing`, replacing the production row at the same (chain,duty,year,day) dedupe index (`:148-182`). No rejection or corroboration is performed for the downgrade.

**Fix (exact).** In `src/farmbench/engine/chain-audit.ts#recordChainAudit`, refuse a caller `status:'missing'` when `hasEvidence` is true (return `state` unchanged or let the handler emit a specific `EVIDENCE_PRESENT` code), or make the dedupe replacement preserve a stronger existing status (`complete`/`waived`) when the incoming one is weaker.

**Positive regression.** After a production `complete` row, `record_chain_audit(status:'missing')` leaves the row `complete`. **Negative regression.** Without evidence, `status:'missing'` and `status:'waived'` without a note still store `missing`; unknown ids still return unchanged/VALIDATION_ERROR.

---

## F-09 — Low — `get_lifecycle_duties` `chainId` filter is absent from the schema

**Evidence.** `tools/registry/w3-read-tools.ts#lifecycleDutiesTool.invoke:611-619` reads `chainId`/`chain_id`, but the tool has no hand-written schema and `input-schema-fallbacks.json#tools` has no `get_lifecycle_duties` entry; `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1253`) contains no `chainId`. `fallbackArgKeysFor` + read-tool narrowing in `registry.ts#TOOL_REGISTRY` therefore omit it, and read-tool validation uses `aliasExpandedSchema(inputSchema)` (`registry.ts:882-883`), so a provider call with `chainId` is rejected at the boundary.

**Fix (exact).** Add `get_lifecycle_duties: ['action','chainId','chain_id']` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` (or give the tool a hand-written closed schema in `w3-read-tools.ts`), so `fallbackInputSchema`/`withRequiredArgs` expose one canonical `chain_id` key and `normalizeToolArgKeys` mirrors it.

**Positive regression.** A provider-visible `exportToolSchemas()` entry for `get_lifecycle_duties` declares the chain filter and a dispatch with `chain_id:'crop-season'` returns only that chain. **Negative regression.** An unknown `chain_id` still returns `UNKNOWN_ID` and no mutation occurs.

---

## F-10 — Low — no pre-Night audit-readiness alert on a fresh run

**Evidence.** `engine/observe-alerts.ts:3020-3032` pushes `verification:audit_readiness` only when `state.extendedSystems?.verification?.outcomes.length > 0` **and** `!fields.auditReady`. A farm that has never run `verify_field` sees no audit-readiness alert, even though `get_lifecycle_duties`/`get_verification_status` would show all 31 duties missing. The persona's whole edge is noticing gaps before Night.

**Fix (exact).** In `src/farmbench/engine/observe-alerts.ts` around line 3020, drop the `outcomes.length > 0` precondition (or replace it with a check that any chain duty is missing / log coverage <100 / certification application is incomplete) and point the alert at `get_verification_status` with the exact unmet prerequisites. Keep the id stable (`verification:audit_readiness`) so notice dedup is unaffected.

**Positive regression.** A fresh opening observation contains `verification:audit_readiness` naming `chain_duties`, `missing_records`, and `operations_log_coverage`. **Negative regression.** Once `auditReady` is true, the alert disappears; no duplicate ids appear after repeated observations.

---

## F-11 — Low — `actor` declared but ignored by `file_log_entry`

**Evidence.** `tools/registry/records.ts#file_log_entry.invoke:32-47` reads `actor` and passes it to `fileOperationsLog`; `engine/operations-log.ts#fileOperationsLog:210-241` never reads `input.actor` and always sets `actor:'owner'` (or the bound order's `operatorId`). The generated schema declares `actor` (`input-schema-fallbacks.json#tools.file_log_entry`), and the handler does not echo it in `ignoredArgs`, violating the ignored-argument policy documented in `tool-domains.md#Ignored argument policy`.

**Fix (exact).** In `src/farmbench/engine/operations-log.ts#fileOperationsLog`, either honour a validated `actor` (restrict to `'owner'` or an employed worker id from `state.labour`) or discard it explicitly and have `tools/registry/records.ts#recordsToolEntries` return `ignoredArgs:['actor']` when it was supplied. Add `actor` to `ECHOED_SOURCE_ARG_KEYS` (`runner/tool-validation.ts`) if the echo path is chosen.

**Positive regression.** `file_log_entry(action:'feed', actor:'W-2', ...)` returns `ignoredArgs:['actor']` and the stored row's actor is authoritative (`owner`/bound operator); the policy report lists no unclassified key. **Negative regression.** A hand-typed actor cannot masquerade as a different worker in inspection evidence; V-01 remains resolved.

---

## Resolved since prior audit

The target folder contained no prior report at the start of this run; the only historical lead is the prompt's post-remediation note (labelled **historical**). Re-checked against current source:

- **V-01 (historical High) — RESOLVED.** The stated mechanism ("caller-filed `action`/`actor`/`target` log strings can satisfy verification record checks because manual log rows have no `workOrderId` binding") is no longer present. `engine/verification.ts#evaluateVerificationCheck:300-311` computes `claimedRecorded` only when `input.state === undefined`; the `verify_field` handler always passes `state` (`scheduler.ts:823`) and the bound-record check uses `loggedWorkOrderIdsFor` (rows with `workOrderId`). An unbound manual row cannot clear `missing_record:`. It is **not re-reported as open**; the narrower residual (coverage leg only) is F-06.
- **V-03 (historical, partially closed) — CONFIRMED partially closed.** `engine/commands.ts#executeCommand:77-88` appends a non-agent command row with a work-order id when present, but the file header and `validity/authority-map.ts:27` state it is intentionally unwired, and a repo-wide symbol search finds no live tick/work-order caller. Machine logging uses `operations-log.ts#recordCompletedWorkOrder` (called at `scheduler/index.ts:2540`). Not re-reported as an open finding.
- **V-02 / V-04 (historical IDs) — no recoverable description.** Neither the prompt nor any report in the target folder defines their subjects. Rather than re-assert stale IDs, current-source findings are reported independently above (F-01..F-11). Do not treat the absence of V-02/V-04 here as a claim about a historical issue that cannot be identified from source.
- Post-remediation symbols `engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (live at `delegation.ts:343`) and `engine/reputation.ts#regulatorStandingView` (live at `observe-views.ts:6055`) were confirmed wired; neither is open.

## Re-audit guard

No finding above is one of the resolved historical items. F-01 is a distinct, newly derived defect in `dutyEvidenceFor`; it was not listed as V-01..V-04. F-06 is the narrow residual of the V-01 mechanism, explicitly scoped to coverage rather than verification record checks, and is reported as Medium rather than as the historical High.
