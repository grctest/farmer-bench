# Stage 5 — Booking, lead time, capacity and idempotency

**Verdict: Pass with findings.** Each check is idempotent within a day and rework hours are integers bound to the prior work order/field; two advertised recovery/bypass details are broken or undisclosed (VER-H2, VER-L3).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Same-day duplicate returns stored result, no mutation | `scheduler.ts:723-740`; `verification.ts#verificationOutcomeFor:699-713` | source-verified |
| Integer rework hours, PASS 0 / ISSUE 1 | `verification.ts:578-583` | source-verified |
| Rework bound to work order and field via `-V` order | `scheduler.ts:846-854` (`createWorkOrder`, `fieldId: prior.fieldId`), `:1137-1143` | source-verified |
| No double credit posting | `verification.ts:800-833` (`creditSettlementYearIndex`, `cleanAuditCreditCents(state) === 0`) | source-verified |
| Operation-bound checks go through capacity activation | `scheduler.ts:871-901` (`activateOperationWorkOrder`, `OVER_CAPACITY` → `end_phase`) | source-verified |
| Standalone bypasses capacity with `STANDALONE-AUDIT` | `scheduler.ts:743-745, 856-870` | source-verified |
| No live producer for `reworkComplete` | `scheduler.ts:1137-1143`; `delegation.ts:319, 452, 633, 646`; grep of `src` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` (stage 1).
- **Registration/availability:** phase `M/A/E`.
- **Handler:** duplicate short-circuit, then machine/operator/zone validation, evidence, work-order allocation (`allocateWorkOrderId`, `:839-843`), inline completion, downstream, persistence.
- **Engine mutation:** `createWorkOrder` (`operation: 'verify_field'`, `effectData: { kind: 'verify_field', checkKind }`) and, for a `stand_count` ISSUE, a proposed replant work order (`followUpOrderId`, `:964-1003`); hired checker pay/fatigue accrual (`:924-948`).
- **Scheduler/Night:** no queued verify work remains; the `-V` order is completed in the call; the replant follow-up is a proposal needing `activate_work_order`.
- **Persistence/invariants:** `verificationKey(workOrderId, checkKind, yearIndex, day)`; `recordVerificationOutcome` dedupes by key (`:778-780`) and caps outcomes at `MAX_VERIFICATION_OUTCOMES = 200` (`:684`).
- **Observation/alert:** `followUpOrderId`, `replantFeasible`, `extraCostCents`, `spoilageDockedCents`, `downstreamCode` in result data (`:1162-1168`).
- **Ledger/NAV:** once-only credit and correction postings (stage 10).
- **Evidence class:** source-verified.

## Findings

- VER-H2 (High): no caller stamps `reworkComplete`, so a recheck cannot clear an ISSUE.
- VER-L3 (Low): standalone audits bypass capacity without disclosing it in the result.
