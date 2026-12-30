# 06 — Pricing and reputation

**Stage verdict: Not functional (as a payable service).** The advertised clean-audit credit is exactly 5,000¢, is not caller-adjustable, and `ISSUE_FOUND` cannot pay it. But the gate that would pay it can never become true in the current source (FVI-01), so the effective price is 0¢. No reputation or buyer-standing input can override a failed check or mint the credit.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `cleanAuditCreditCents` not a tool arg; `get_verification_status` readout; `verify_field` Scheduler | source-verified |
| Reachable | Partial | Credit depends on `auditReady`; `auditReady` is unreachable because `chainAuditReport.traceable` is impossible (FVI-01) | source-verified |
| Executed | Partial | `recordVerificationOutcome` contains the single 5,000¢ posting branch; branch never triggers | source-verified (no runtime probe) |
| Effective | Not functional | No state path can produce `creditCents === CLEAN_AUDIT_CREDIT_CENTS && cleanAuditCreditCents(state) === 0` in a normal run; constant and gate exist but dead | source-verified |
| Observable and recoverable | Partial | `get_verification_status` reports `cleanAuditCreditCents` and `unmetPrerequisites` (`chain_duties`) but no way to satisfy them | source-verified |
| Settled and durable | Partial | Posting path uses `postLedgerEntry` (cash debit, other_income credit) and `accountBalanceCents`; unreachable; no second payer exists | source-verified |
| Repeatable and economical | Not functional | The economic reward cannot be earned; not inferred from any reference seed | source-verified |

## Trace

- **Published price.** `CLEAN_AUDIT_CREDIT_CENTS = 5000` (`verification.ts:686`). `cleanAuditCreditCents(state)` returns `CLEAN_AUDIT_CREDIT_CENTS` only when `verificationFieldsFor(state).auditReady`; otherwise 0. No tool accepts a credit-cent argument.
- **Eligibility gates.** `verificationFieldsFor`: `outcomes.length > 0`, `missingRecords === 0`, `!yearMissingRecords`, `!openIssue`, `outcomes.every(finding === 'PASS')`, `operationsLogCoverage === 100`, `chainAuditReport.traceable`. All are state-derived.
- **Issues don't pay.** Any `ISSUE_FOUND` breaks `outcomes.every(PASS)` and/or `openIssue`; no caller label can set `auditReady`.
- **Standing / reputation.** `verification.ts` imports no reputation state and never modifies `state.reputation` on a pass. No buyer/agent reputation override exists. A `spray_card` issue does reduce one neighbour's standing by 5 (see [11-standing.md](11-standing.md)); a fail cannot silently improve standing.
- **Payment path.** Only `recordVerificationOutcome` posts `Clean audit credit ${record.key}`: debit `cash`, credit `other_income`, update `finance.cashCents`, stamp `creditSettlementYearIndex`. `settled = previous?.creditSettlementYearIndex !== undefined` prevents any second payment across years.
- **Why it never pays.** `auditReady` requires `chainAuditReport(state).traceable`, which requires all 31 `LIFECYCLE_CHAINS` duties to have a `complete` `chainAudit` record. `recordChainAudit` marks `complete` only when `dutyEvidenceFor` finds a completed work order matching the duty id or a `duty.toolNames` value as a work-order operation. `soil-test`, `sell`, `acquire`, etc. have no such path, so at least one duty is always missing → `traceable` false → `auditReady` false → credit 0. See FVI-01.
- **Ledger/NAV.** If reachable, 5,000¢ posts once; `traceabilityCreditCents` would be set and `environmentalQualityBreakdown` would exclude it once `creditSettlementYearIndex` is set to avoid double-counting. As implemented, neither state appears.
- **Findings.** FVI-01, FVI-06, FVI-12.
- **Runtime status.** Not re-probed.
