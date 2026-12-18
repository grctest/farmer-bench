# Stage 6 — Pricing and reputation (5,000¢ clean-audit credit)

**Verdict: Fail.** The published credit is exactly 5,000¢, is not caller-adjustable, and an ISSUE_FOUND never pays — but the credit is structurally unreachable because its chain-audit gate can never be satisfied (VER-C1).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Credit exactly 5,000¢ | `verification.ts#CLEAN_AUDIT_CREDIT_CENTS:686`; `cleanAuditCreditCents:911-913` | source-verified |
| No caller price argument in schema | `scheduler.ts:626-659` (no credit/price key) | source-verified |
| ISSUE_FOUND cannot pay | `verification.ts:899-906` (`outcomes.every(PASS)`, `!openIssue`), `:911-913` | source-verified |
| Credit posts once on 0→5,000 transition, not twice | `verification.ts:791, 800-833` | source-verified |
| Reputation/standing cannot override the gate | `verification.ts#verificationFieldsFor:841-908` (reads no reputation) | source-verified |
| Gate includes `chainAuditReport(...).traceable` | `verification.ts:855, 906` | source-verified |
| Chain traceability requires all duties `complete`, but many have no work-order evidence path | `chain-audit.ts#chainAuditReport:41-98`, `#dutyEvidenceFor:101-114`, `#recordChainAudit:117-146`; `lifecycle-chains.ts:105-235`; `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:71-101` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` has no credit/amount argument; `verify_ecosystem_credits` has no amount argument (`advanced-systems.ts:2204-2215`).
- **Registration/availability:** as stage 1.
- **Handler:** `recordVerificationOutcome` computes `creditCents = cleanAuditCreditCents(next)` and posts only when it equals 5,000, the prior state's value was 0, and no settlement year exists (`verification.ts:791-833`).
- **Engine mutation:** balanced `cash`/`other_income` ledger entry, recomputed `finance.cashCents`, `traceabilityCreditCents` and `creditSettlementYearIndex` (`verification.ts:805-832`).
- **Scheduler/Night:** no Night path re-pays; `creditSettlementYearIndex` survives ticks and years.
- **Persistence/invariants:** `assertVerificationState` requires the stored book credit to equal `cleanAuditCreditCents` when outcomes exist (`invariants-extra.ts:2217-2223`).
- **Observation/alert:** `get_verification_status` publishes `cleanAuditCreditCents` and `unmetPrerequisites` (`records.ts:105-112`); no `buildObservation` slice (VER-M2).
- **Ledger/NAV:** cash based; NAV book bucket neutralized after settlement (`scoring.ts:689-707`).
- **Evidence class:** arithmetic/unreachability is source-derived, not runtime-probed.

## Findings

- VER-C1 (Critical): repair chain-audit traceability gating so the credit is earnable.
- VER-H2 (High): no rework-clearing producer compounds the pricing failure after any ISSUE.
