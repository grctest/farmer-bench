# Stage 5 - Verification

**Verdict: Executed, Effective and Settled in source; runtime not re-probed.**

`verify_field` runs a behind-the-machine check against a completed prior order, derives findings from persisted machine settings and state, prices rework, records a bounded outcome, and can backfill the logbook. `record_chain_audit` validates duty ids against the published registry and derives status from actual work evidence. A clean audit posts a real, capped cash credit once.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `verify_field` | `scheduler.ts:603` | source-verified |
| Exposed | `record_chain_audit` / `get_chain_audit` | `foundation.ts:229`, `:197`, dispatched at `:1137-1230` | source-verified |
| Exposed | `get_records_status` | `records.ts:57` | source-verified |
| Reachable | prior order must be complete | `WORK_ORDER_NOT_COMPLETE` (`scheduler.ts:665-675`) | source-verified |
| Executed | check evaluation | `evaluateVerificationCheck` (`verification.ts`), `VERIFY_CHECK_OPERATIONS` | source-verified |
| Effective | evidence from state | machine settings and persisted outcomes; caller readings ignored for feed/bin checks (tool description) | source-verified (description + function presence) |
| Effective | missing-record pricing | `MISSING_RECORD_REWORK_HOURS = 2`, `MISSING_RECORD_LABOUR_CENTS_PER_HOUR = 1500`, `MAX_MISSING_RECORD_COST_CENTS = 5000` (`operations-log.ts:29-33`) | source-verified |
| Effective | duty registry | `allDuties()` (`lifecycle-chains.ts`), `recordChainAudit` (`chain-audit.ts:117`) | source-verified |
| Effective | clean-audit credit | `cleanAuditCreditCents` (`verification.ts:916`) → `CLEAN_AUDIT_CREDIT_CENTS = 5000` (`:691`) posted once per year (`:796-830`) | source-verified |
| Observable | fields + unmet prerequisites | `verificationFieldsFor` (`:836-913`), `get_verification_status` (`records.ts:99`) | source-verified |
| Settled | cash/other_income posting | `postLedgerEntry` (`verification.ts:809-827`) | source-verified |
| Invariant | outcome ledger bounded and credit agrees with gate | `assertVerificationState` (`invariants-extra.ts:2004-2043`), `MAX_VERIFICATION_OUTCOMES = 200` | source-verified |
| Repeatable | same order+kind+day does not double-charge | dedupe by key (`verification.ts:785-787`) | source-verified |
| Runtime | a season of checks | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Audit status is state-derived, not caller-asserted | `dutyEvidenceFor` (`chain-audit.ts:91-105`), status mapping (`:141-149`) | source-verified |
| Waiver needs a note | `chain-audit.ts:142-148` | source-verified |
| Credit requires zero missing records, no open issue, all passes, 100% log coverage and a traceable chain | `auditReady` (`verification.ts:880-912`) | source-verified |
| Credit is capped regardless of the number of checks | `CLEAN_AUDIT_CREDIT_CENTS` (`:691`) | source-verified |
| Credit is only settled once | `creditSettlementYearIndex` guard (`:806-808`) | source-verified |
| Verification backfills the logbook | `withAutoRecordedWorkOrders(next)` (`scheduler.ts:1121`) | source-verified |

## Gaps

- None beyond R-38-01 (over-broad due matching) and R-38-03 (pre-filed evidence), which affect what verification can trust.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
