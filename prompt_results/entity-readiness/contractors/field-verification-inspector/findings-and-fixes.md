# Findings and fixes — Field verification inspector

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 5 | verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity |
| L-2 | Low | 1 | Compliance docs list six check kinds while the tool admits eight |

## M-1 — verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity (Medium)

**Evidence (source-verified).** `tools/registry/scheduler.ts#verify_field:773-798` builds `WO-...-V` and calls reserveWorkOrder/activateWorkOrder/advanceWorkOrder/completeWorkOrder inline, using `machineId.length > 0 ? machineId : 'STANDALONE-AUDIT'`; unlike normal field-work activation it does not call capacityResourcesForState or operatorQualifiedForOperation.

**Fix (exact file/symbol).** In `scheduler.ts#verify_field`, route the verification order through `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (or a capacity-aware equivalent) and refuse STANDALONE-AUDIT when no qualified machine/operator is free, with an actionable enablingTool.

**Positive regression scenario.** A check filed while the fleet/crew are saturated returns a capacity rejection with activate_work_order/repair_machine guidance; a free qualified resource allows the check.

**Negative regression scenario.** A standalone audit with no worker still records PASS/ISSUE and rework hours but never mints machine capacity or skips qualification silently.

## L-2 — Compliance docs list six check kinds while the tool admits eight (Low)

**Evidence (source-verified).** `lat.md/compliance-trade.md:55` names six concrete check kinds; `state/foundation-seams.ts#VERIFY_CHECK_KINDS:60` (imported at scheduler.ts:53) admits dig_check, coverage_check, loss_check, stand_count, spray_card, feed_audit, bin_probe and calibration_check.

**Fix (exact file/symbol).** Update `lat.md/compliance-trade.md#Chain audit and verification` to list all eight kinds and note which stand-alone audits name no field operation.

**Positive regression scenario.** Provider-facing docs and the exported schema enumerate the same eight strings.

**Negative regression scenario.** An unknown check kind still returns VALIDATION_ERROR from the closed schema.

## Now-fixed items (stale findings resolved in current source)

### H-1 — Clean-audit credit let a later PASS supersede an ISSUE — FIXED

**Evidence (source-verified).** `engine/verification.ts#verificationFieldsFor:808-846` now computes `openIssue` over the crop year and only treats an ISSUE as cleared when a later record for the same workOrderId/checkKind carries `reworkComplete === true`; it also checks `yearMissingRecords` and all outcomes PASS. `cleanAuditCreditCents:851-852` is gated on that auditReady result, so an unsubstantiated recheck no longer mints the 5,000c credit.

This stale finding is no longer reported as an open gap; it is retained here as a separately labeled now-fixed item so the re-run is auditable.
