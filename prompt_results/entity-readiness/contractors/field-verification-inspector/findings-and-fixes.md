# Findings and fixes — Field verification inspector (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Eight check kinds, effect-data comparison, rework and clean-audit credit are live and durable. Economic result: No profitability claim; the standalone audit work order bypasses capacity.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`.

## Open findings

### M-1 — verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/scheduler.ts#verify_field:773-798` builds `WO-…-V` and calls reserve/activate/advance/complete inline using `machineId.length > 0 ? machineId : 'STANDALONE-AUDIT'`; unlike normal activation it does not call `capacityResourcesForState` or `operatorQualifiedForOperation`.

**Fix (exact file/symbol).** Route the verification order through `registry-work-order-activation.ts#activateOperationWorkOrder` (or a capacity-aware equivalent) and refuse STANDALONE-AUDIT when no qualified machine/operator is free, with an actionable enablingTool.

**Positive regression scenario.** A check filed while fleet/crew are saturated returns a capacity rejection with `activate_work_order`/`repair_machine` guidance.

**Negative regression scenario.** A standalone audit with no worker still records PASS/ISSUE but never mints machine capacity or skips qualification silently.

### L-2 — Compliance docs list six check kinds while the tool admits eight (Low, OPEN)

**Evidence (source-verified).** `lat.md/compliance-trade.md:55` names six kinds (dig_check, stand_count, coverage_check, spray_card, loss_check, bin_probe); `engine/state/foundation-seams.ts#VERIFY_CHECK_KINDS:60` admits eight, adding feed_audit and calibration_check, imported at `scheduler.ts:53`.

**Fix (exact file/symbol).** Update `lat.md/compliance-trade.md#Chain audit and verification` to list all eight kinds and note which stand-alone audits name no field operation.

**Positive regression scenario.** Provider-facing docs and exported schema enumerate the same eight strings.

**Negative regression scenario.** An unknown check kind still returns VALIDATION_ERROR from the closed schema.


## Resolved since the prior audit

### H-1 — Clean-audit credit let a later PASS supersede an ISSUE — FIXED — NOW-FIXED

**Evidence (source-verified).** `engine/verification.ts#verificationFieldsFor:808-846` now computes `openIssue` over the crop year and clears an ISSUE only when a later record for the same workOrderId/checkKind carries `reworkComplete===true`; it also checks `yearMissingRecords` and all outcomes PASS. `cleanAuditCreditCents:851` is gated on that auditReady result.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

- **Resolved:** H-1 — `verification.ts#verificationFieldsFor` computes `openIssue` over the crop year and clears on later `reworkComplete`. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
