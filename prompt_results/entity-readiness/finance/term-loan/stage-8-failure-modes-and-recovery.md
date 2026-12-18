# Stage 8 — Failure modes and recovery (term loan)

Verdict: **Partially functional (findings TL-B, TL-C, TL-D)**. Claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Failure mode | Rejection / recovery evidence | Result |
|---|---|---|
| Insufficient cash (voluntary repay) | `repay_term_loan` returns `INSUFFICIENT_FUNDS` with `cashCents`, `requiredCents`, `shortfallCents`, `enablingTool: 'borrow_operating_line'` (`finance.ts:687-699`); engine `repayTermLoan` throws `FarmBenchError('INSUFFICIENT_FUNDS', ...)` (`finance.ts:872`). State unchanged; no cash minted. | Pass |
| Insufficient cash (guarantee fee) | `request_credit` returns `INSUFFICIENT_FUNDS` before any ledger write (`finance-credit.ts:455-470`). | Pass |
| Ineligible collateral | `pledge_collateral` → `INELIGIBLE_COLLATERAL` (needs `record_warehouse_receipt`) and `UNKNOWN_COLLATERAL` (`finance-credit.ts:818-845`). `request_credit`'s `collateralId` path validates only non-blank (`lender.ts:651`) and records the pledge at Night unchecked (`finance.ts:1000`). | **Partial — TL-B** |
| Missed notice / notice deadline | `request_emergency_micro` cross-year notice (`finance.ts:805-820`); `CREDIT_DISBURSED` notice (`finance.ts:1032`); covenant notices (`lender.ts:1201/:1242`). No notice for Night auto-draw or term-loan default. | **Partial — TL-C, TL-D** |
| Covenant breach | `checkLenderCovenants` posts `COVENANT_WAIVER` with `cureByDay = 313` (`lender.ts:1204-1209`) and `COVENANT_DEFAULT` after the cure window (`:1242`); `get_lender_status` discloses `nextCovenantCheckDay`. | Pass |
| Caller-forged price / rate | `CREDIT_RATE_TENOR_ARG_KEYS` echoed (`finance-credit.ts:233-237`); `get_credit_status` echoes unless `whatIf` (`finance.ts:1376`). `premiumRate` silently ignored / `premiumCents` falsely whitelisted. | **Partial — TL-A** |
| Duplicate settlement | `ALREADY_CLOSED` via `termLoanRepaidKey` (`finance.ts:662-674`, `:832`); `ALREADY_REFINANCED` with `-refi-` guard (`:760-779`); `term_loan_default_settled:<id>` prevents repeat default (`:663-666`); `issueTermLoan` duplicate-id `TypeError` (`:455`). | Pass |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` enabling tool (`lender.ts:844-914`); every consumed-lot outlet calls the shared guard (Stage 5); `pay_off_lien` → `release_lien` → sale is a working recovery chain (`finance-credit.ts:998/:898`). | Pass |
| Rating-D / underwriting denial | `creditProductAvailable` returns `NO_NEW_CREDIT` (`credit.ts:785`); `request_credit` returns `CREDIT_DENIED` with specific reason and enabling tool (`finance-credit.ts:358-377`). | Pass |
| Horizon miss | `LEAD_TIME_EXCEEDS_HORIZON` with `nextApplicationDay` (`finance-credit.ts:391-409`), no fee posted. | Pass |

## Complete trace

- **Public tool / action / schema**: `repay_term_loan`, `refinance_loan`, `request_credit`, `request_emergency_micro`, `pay_off_lien`, `release_lien`, `pledge_collateral`, `get_credit_status`, `get_lender_status`.
- **Registration and availability predicate**: all registered once in finance domain, phase `M/A/E` except the `'*'` reads; no hidden prerequisite.
- **Handler / engine mutation**: rejection branches return `state` unchanged or marker-only; success branches post balanced entries through `applyEffects`/`postLedgerEntry`.
- **Scheduler/Night caller**: `serviceDueTermLoans`/`interestAccrualNight` for missed deadlines; all other failures are synchronous tool calls.
- **Persisted state and invariants**: rejection never breaks `assertFinance` ledger/loan equality; `defaultedLoanId` must name a live loan (`invariants.ts:1292`).
- **Observation/alert**: rejection codes are registered (`tool-codes.ts`) and classified non-harness (`toolStatusForCode`); missing notices are TL-C/TL-D.
- **Ledger/NAV settlement**: no mutation on rejection; partial repayment posts `min(requested, balance)` once.
- **Evidence class**: **source-verified**; no runtime probe.

Findings are detailed in `findings-and-fixes.md`.
