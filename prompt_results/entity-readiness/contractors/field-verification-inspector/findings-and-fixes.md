# Findings and fixes — Field verification inspector

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 4, 6, 10 | Clean-audit credit gate uses only the latest outcome per (work order, check kind), so a later PASS can supersede an ISSUE |
| M-1 | Medium | 5 | verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity |
| L-2 | Low | 1 | Compliance docs list six check kinds while the tool admits eight |

## H-1 — Clean-audit credit gate uses only the latest outcome per (work order, check kind), so a later PASS can supersede an ISSUE (High)

**Evidence (source-verified).** `src/farmbench/engine/verification.ts#currentVerificationOutcomes` keeps the last record per `workOrderId:checkKind` (lines 685-694). `verificationFieldsFor` sets `auditReady` when `outcomes.every(finding === 'PASS')` and no missing records (lines 815-821). `recordVerificationOutcome` then pays 5,000c when the credit transitions from zero and `creditSettlementYearIndex` is unset (lines 740-772). A failed check followed by a passing recheck on a later day therefore unlocks the credit with no evidence that rework was completed.

**Fix (exact file/symbol).** In `src/farmbench/engine/verification.ts#verificationFieldsFor`, gate `auditReady` on all outcomes in the crop year (or require a `reworkComplete` stamp on the superseding record written by the ISSUE follow-up), and keep `currentVerificationOutcomes` only for the 'last' readout.

**Positive regression scenario.** An ISSUE followed by an unsubstantiated PASS still yields zero credit; an ISSUE followed by a recorded rework completion and PASS pays 5,000c once.

**Negative regression scenario.** A season with only clean PASS outcomes still pays once, and the invariant `traceabilityCreditCents === cleanAuditCreditCents(state)` continues to hold.

## M-1 — verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/scheduler.ts#verify_field` builds id `WO-...-V` and calls `reserveWorkOrder`, `activateWorkOrder`, `advanceWorkOrder` and `completeWorkOrder` inline (lines 770-790), using `machineId.length > 0 ? machineId : 'STANDALONE-AUDIT'` and an optional operator. It never calls `capacityResourcesForState` or `operatorQualifiedForOperation`, unlike normal field-work activation.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/scheduler.ts#verify_field`, route the verification order through `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (or a capacity-aware equivalent) and refuse `STANDALONE-AUDIT` when no qualified machine/operator is free, with an actionable `enablingTool`.

**Positive regression scenario.** A check filed while the fleet and crew are saturated returns a capacity rejection with `activate_work_order`/`repair_machine` guidance; a free qualified resource allows the check.

**Negative regression scenario.** A standalone audit with no worker still records PASS/ISSUE and rework hours, but never mints machine capacity or skips qualification silently.

## L-2 — Compliance docs list six check kinds while the tool admits eight (Low)

**Evidence (source-verified).** `lat.md/compliance-trade.md#Chain audit and verification` names six concrete check kinds; `src/farmbench/tools/registry/scheduler.ts:562-580` admits dig_check, coverage_check, loss_check, stand_count, spray_card, feed_audit, bin_probe and calibration_check via `VERIFY_CHECK_KINDS`.

**Fix (exact file/symbol).** Update `lat.md/compliance-trade.md#Chain audit and verification` to list all eight kinds and note which stand-alone audits (feed_audit, calibration_check) name no field operation.

**Positive regression scenario.** Provider-facing docs and the exported schema enumerate the same eight strings.

**Negative regression scenario.** An unknown check kind still returns `VALIDATION_ERROR` from the closed schema.

## Absent or stale symbols noted

- `evaluateVerificationCheck`, `cleanAuditCreditCents`, `VERIFY_MIN_CONDITION`, `DIG_MIN_SKILL`, `BIN_PROBE_MOISTURE_LIMIT_PCT` all exist in `src/farmbench/engine/verification.ts`.
- `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` exist in `src/farmbench/engine/state/foundation-seams.ts` and are shared with configure tools.
- No `verify_field` alias or shadow registration exists; `verify_ecosystem_credits` is a separate, single entry.
