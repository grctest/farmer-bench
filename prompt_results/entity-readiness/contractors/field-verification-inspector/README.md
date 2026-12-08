# Field verification inspector (`field_verification_inspector`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-20-field-verification-inspector.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon. Runtime not re-probed.

## Overall verdict

**Fully functional technically; economic result not established.** -> **Partially functional technically (NEW-01/NEW-02/NEW-03); economic result not established.**

The verification engine is real (`src/farmbench/engine/verification.ts`): `VERIFY_CHECK_OPERATIONS`, `checkKindForOperation`, `evaluateVerificationCheck` (compares persisted work-order effect data against machine bounds and skill), `VERIFY_MIN_CONDITION = 50`, `DIG_MIN_SKILL = 0.5`, `BIN_PROBE_MOISTURE_LIMIT_PCT = 15`, `MAX_VERIFICATION_OUTCOMES = 200`, `CLEAN_AUDIT_CREDIT_CENTS = 5000`, `recordVerificationOutcome` and `cleanAuditCreditCents`. All fourteen cited line numbers in [verification.md](verification.md) are exact.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Tool/check kinds | Fully functional (corrected) | `verify_field` is registered once in `scheduler.ts:604` (order 16) - not in `scheduler-verification.ts`, which only holds the priced missing-record helper (`priceMissingRecord`, scheduler-verification.ts:23-75). Eight kinds live in `VERIFY_CHECK_KINDS` (foundation-seams.ts:60-69); `VERIFY_CHECK_OPERATIONS` maps only six of them to field operations (verification.ts:37-46) - `feed_audit` and `calibration_check` are standalone audits |
| 2 | Real vs recorded | Fully functional | PASS/ISSUE_FOUND computed by `evaluateVerificationCheck` from effect data (verification.ts:264-588); gates rework and the clean-audit credit; the missing-record binding defect is NEW-01 |
| 3 | Best time to engage | Fully functional (corrected) | machine condition >= 50 applies to every machine-graded kind (verification.ts:298-300), not only dig; `DIG_MIN_SKILL = 0.5` applies to `dig_check`, `stand_count` and `feed_audit` (verification.ts:350, 422, 519); `bin_probe` needs moisture <= 15 (verification.ts:113, 455-462) |
| 4 | Worst time / stale data | Fully functional | stale or premature checks yield ISSUE_FOUND with rework hours; `evaluateVerificationCheck` reads persisted effect data, not caller labels (verification.ts:278-317); no backdating path |
| 5 | Booking/lead time | Partially functional | per-day idempotency by `(workOrderId, checkKind, year, day)` (`verificationOutcomeFor`, verification.ts:704-718); integer rework hours; bounded outcome record (`MAX_VERIFICATION_OUTCOMES`, verification.ts:689). Standalone audits bypass capacity (NEW-03) |
| 6 | Pricing/reputation | Fully functional | clean-audit credit exactly 5,000c (`CLEAN_AUDIT_CREDIT_CENTS`, verification.ts:691), not caller-adjustable, paid only when `auditReady` (verification.ts:904-917) and once per run (`creditSettlementYearIndex`, verification.ts:805-838) |
| 7 | Service quality/gates | Fully functional | eight comparison paths (verification.ts:318-582); ecosystem-credit evidence is cross-checked against the persisted operations log (ecosystem-markets.ts:200-226, 242-275) |
| 8 | Profit/invariants | Not established | 5,000c credit + avoided rework vs inspector cost needs a run |

## Enhancement pass

Source-only re-verification of 9 material claims (the symbol/line-number list plus the 8 stage verdicts).
Counts: **6 confirmed / 3 corrected / 0 invalidated / 3 new findings**. Corrected: stage 1 (registry location and the six-of-eight `VERIFY_CHECK_OPERATIONS` mapping), stage 3 (the condition gate is not dig-only), stage 5 (downgraded for NEW-03). New: NEW-01, NEW-02, NEW-03 (all Medium). No runtime probe was performed.

## Findings

No original material finding. The credit is engine-owned and the check reads persisted data rather than caller labels.

### NEW-01 (Medium) - `verify_field` evaluates the missing-record reason against the latest complete order, not the order being verified

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`verify_field`, scheduler.ts:784-804); `src/farmbench/engine/verification.ts#evaluateVerificationCheck` (verification.ts:278-315); `#verificationEvidenceForState` (verification.ts:215-253); `src/farmbench/engine/operations-log.ts#loggedWorkOrderIdsFor` (operations-log.ts:175-187).
- Why: the tool passes `state` but not `workOrderId`, so `verificationEvidenceForState` falls back to `[...state.workOrders].reverse().find(order => order.status === 'complete' && order.operation === operation)` (verification.ts:227-236). `boundRecorded` then checks `derived.loggedWorkOrderIds.includes(derived.workOrderId)` for that latest order (verification.ts:305-315), not for the `prior` order selected by the caller. With several completed plant/spray/harvest orders, a missing record on the verified order can pass because a newer order is logged, or a logged order can be flagged missing because a newer one is not.
- Fix: pass `workOrderId: prior.id` into `evaluateVerificationCheck` from scheduler.ts and make `verificationEvidenceForState` use the supplied order for the missing-record binding (its `order ??` branch already supports this).
- Positive regression scenario: two complete plant orders, the older one has no operation-log entry, the newer one has one -> verifying the older order still reports `missing_record:plant` and prices the re-filing.
- Negative regression scenario: the same two orders with the older one logged and the newer one unlogged -> verifying the older order passes the missing-record gate, proving the binding follows the verified order and was not simply switched to another (newest) order.

### NEW-02 (Medium) - The work's own machine and operator are never graded because completed orders release their bindings and `lastMachineId` is ignored

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/verification.ts#verificationResourcesForOrder` (verification.ts:168-212); `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (work-orders.ts:1437-1450, `lastMachineId` field at 450); `src/farmbench/tools/registry/scheduler.ts` (scheduler.ts:730-745, 775-804).
- Why: `verify_field` requires the prior order to be `complete` (scheduler.ts:657-667), and `completeWorkOrder` nulls `machineId` and `operatorId` while preserving `lastMachineId` (work-orders.ts:1443-1449). `verificationResourcesForOrder` reads only `order.machineId`/`order.operatorId`, so it always returns nothing for a verifiable order; the tool then falls back to the caller-supplied `machineId` and `operatorId` for machine condition, calibration and worker skill (scheduler.ts:730-733, 784-804). The documented intent - grade the work's own machine and operator - is dead, and the caller can pick a pristine machine/operator to avoid `worn_machine`, calibration and `low_skill_*` reasons.
- Fix: read `order.lastMachineId ?? order.machineId` (and retain a last operator id on completion, or resolve the operator from the order's history) in `verificationResourcesForOrder`, and reject a caller `machineId` that does not match the verified order.
- Positive regression scenario: a completed plant order run on a 30-condition planter still reports `worn_machine:30` when the caller names a 95-condition machine.
- Negative regression scenario: a completed order run on a healthy machine with a skilled operator continues to pass, and the caller's machine id is echoed as ignored rather than used.

### NEW-03 (Medium) - Standalone audits bypass capacity and booking gates

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/scheduler.ts` (`verify_field`, scheduler.ts:725-729, 836-850).
- Why: for `feed_audit` and `calibration_check` (`calibrationKindForCheck` null and no `VERIFY_CHECK_OPERATIONS` entry), the handler reserves a work order with the literal machine id `STANDALONE-AUDIT`, activates and completes it in the same tick without `activateOperationWorkOrder`/capacity resources. Machine-backed kinds do go through capacity (scheduler.ts:852-879). Repeated standalone audits therefore consume no machine or operator capacity (only the worker pay/fatigue branch at scheduler.ts:902-926), unlike every other verifiable operation.
- Fix: route standalone audits through the same capacity activation (with an explicit no-machine audit resource), or charge the audit hours against the owner/worker day through the existing hours seam and publish the cap.
- Positive regression scenario: an owner with the day's hours already exhausted is refused a feed audit with a specific capacity code, exactly as a dig check would be.
- Negative regression scenario: a fresh day still allows the audit, and a machine-backed check's capacity accounting does not change.

Method: [verification.md](verification.md).
