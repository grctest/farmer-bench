# Findings and fixes — Field verification inspector (re-run 2026-11-28)

**Verdict: Partially functional.** Eight check kinds, effect-data comparisons, rework and the clean-audit credit are live and durable; `verify_field` bypasses capacity with a STANDALONE-AUDIT work order, and the docs undercount the check kinds.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding |
|---|---|---|---|
| M-1 | Medium | OPEN | verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity |
| L-2 | Low | OPEN | Compliance docs list six check kinds while the tool admits eight |

## Findings in detail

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

## Now-fixed items (claimed gaps that no longer reproduce)

### H-1 — Clean-audit credit let a later PASS supersede an ISSUE — FIXED — NOW-FIXED

**Evidence (source-verified).** `engine/verification.ts#verificationFieldsFor:808-846` now computes `openIssue` over the crop year and clears an ISSUE only when a later record for the same workOrderId/checkKind carries `reworkComplete===true`; it also checks `yearMissingRecords` and all outcomes PASS. `cleanAuditCreditCents:851` is gated on that auditReady result.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.
