# Stage 2 — Opening and eligibility (operating line)

Verdict: **pass** — opening checks published limits, posts once, rejects non-destructively. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `borrow_operating_line` single entry, domain `finance`, M/A/E | source-verified | `tools/registry/finance.ts:165` | pass |
| Filed line limit honoured before draw | source-verified | `finance.ts:176-190` (`lenderLineLimitCents`) | pass |
| Positive-amount and headroom checks | source-verified | `engine/finance.ts:235-246` | pass |
| Balanced cash/operating_loan posting once | source-verified | `engine/finance.ts:247-267` (`applyEffects` post) | pass |
| Rejection posts nothing and returns specific code | source-verified | `tools/registry/finance.ts:181-190,231-237` | pass |
| Consent path is state-derived | source-verified | `finance.ts:196-222` | pass |

## Full trace

- **Public tool/action + schema:** `borrow_operating_line` / `borrow`; generated schema includes `amountCents` but **not** `consent` (F-01).
- **Registration/availability:** one entry in `financeToolEntries`; no availability gate; phase M/A/E; dry-run wrapped (`DRY_RUN_DOMAINS` includes finance).
- **Handler:** `tools/registry/finance.ts:171-238` — `lenderLineLimitCents` cap, `borrowOperatingLine`, optional consent gated on `lenderPackageStatus`, zero open breaches, rating ≠ D, no `collateral_sold_without_consent`.
- **Engine mutation:** `engine/finance.ts#borrowOperatingLine` posts `{cash debit, operating_loan credit}` and increments `finance.debtCents`; `engine/ledger.ts#postLedgerEntry` rejects unbalanced.
- **Scheduler/Night:** `engine/finance/lending-night.ts#interestAccrualNight:94-100` auto-draws to cover negative cash within `operatingLineCents - debtCents`.
- **Persisted state/invariants:** `finance.debtCents`, `finance.cashCents`, ledger; hub asserts ledger cash equals `finance.cashCents` and term loans match `termLoans`.
- **Observation/alert:** `LOAN_LIMIT_EXCEEDED` carries `enablingTool: 'get_lender_status'`; `INVALID_AMOUNT` is non-destructive.
- **Ledger/NAV:** draw raises cash and liability equally; `scoring.ts#computeNav:586-590` counts `debtCents`.
- **Fix refs:** F-01 (schema `consent`), F-03.
