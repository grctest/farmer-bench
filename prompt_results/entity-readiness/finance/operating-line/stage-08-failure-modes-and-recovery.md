# Stage 8 — Failure modes and recovery (`operating line`)

**Stage verdict: Partially functional (source-verified).**

| Failure | Code/source | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` (`finance-credit.ts:350-358`); `LOAN_LIMIT_EXCEEDED` (`finance.ts:274-287`) | Yes | `borrow_operating_line` | source-verified |
| Ineligible collateral | `CREDIT_DENIED` with `borrowingBaseCents` (`finance-credit.ts:274-306`) | Yes | `pledge_collateral` / `file_lender_package` | source-verified |
| Missed notice / deadline | Night penalty postings + notices (`finance/lending-night.ts`, `finance/finance-system.ts`) | Yes — priced, not rolled back | named enabling tools in notices | source-verified |
| Covenant breach | `checkLenderCovenants` + `covenantRemedy` (`lender.ts:795+,401-420`) | Yes | `covenantRemedy` path | source-verified |
| Caller-forged price/rate | ignored `rating`, `primePct`, `premiumRate` (`finance-credit.ts:180-195`) — but status filing flags accepted (OL-01) | Yes | `whatIf` only | source-verified |
| Duplicate settlement | idempotent scheduled ids via `uniqueId`; `postLedgerEntry` refuses duplicate accounts per posting | Yes | retry with new id | source-verified |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`lender.ts:661-691`) | Yes | `release_lien` | source-verified |
| Fractional draw | raw `TypeError` → `HARNESS_ERROR` (OL-03) | State unchanged, but misclassified | typed validation needed | source-verified |
| Late disbursement | scheduled beyond horizon (OL-04) | Yes but unrealisable in scored year | reorder earlier | source-verified |

**Invariants:** ledger balance (`ledger.ts:141-168`), unique ids, bounded money. No runtime retry was executed.

**Findings:** OL-01, OL-02, OL-03, OL-04. **Regressions:** positive — each domain rejection returns unchanged state and a named enabling tool; negative — a forged rate or duplicate id cannot mint cash.
