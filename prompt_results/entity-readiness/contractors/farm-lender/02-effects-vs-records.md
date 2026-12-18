# Stage 2 - What it actually does versus what it only records

**Contract:** credit activity must change real limits, spreads, liens, cash and sale eligibility rather than only appending records; `lenderPackageStatus`, `checkLenderCovenants` and `lienSaleGuard` must consume persisted truth, so an incomplete package really changes the limit, a breach really changes terms and a pledge really blocks a sale. A notice or ledger note without a downstream gate is not an implemented relationship.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Package completeness changes persisted terms | `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` writes `lender_line_limit:<year>:cents`, `lender_line_spread:<year>:pts` and `lender_filed_day:<year>` from `src/farmbench/engine/lender.ts#operatingLineLimit` (incomplete: `INCOMPLETE_PACKAGE_LIMIT_PCT` 0.8 + `INCOMPLETE_PACKAGE_SPREAD_PTS` 1) | source-verified |
| Persisted limit is consumed | `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (lines 386-415) reads `lenderLineLimitCents` and refuses `LOAN_LIMIT_EXCEEDED` | source-verified |
| Persisted spread is consumed | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (lines 71-85) adds `lenderLineSpreadPts` and `lender_spread_step_up_pts` into the line rate | source-verified |
| Limit is not consumed everywhere | `interestAccrualNight` (lines 91-101) and `src/farmbench/engine/finance.ts#serviceDueTermLoans` (lines 667-681) call `borrowOperatingLine` against `operatingLineCents - debtCents`, never the persisted limit | source-verified |
| A breach changes terms | `src/farmbench/engine/lender.ts#checkLenderCovenants` posts a `professional_fees`/`cash` waiver fee, increments `lender_spread_step_up_pts`, stamps a cure day and can apply a rating/reputation default | source-verified |
| A pledge blocks sales | `src/farmbench/engine/lender.ts#lienSaleGuard` / `#lienSaleStatusForLot` are called from grain, specialty, elevator, structure, machinery, auction, lease, manure, perennial, fish, power-export and contract outlets (e.g. `structures.ts:230`, `markets.ts:208,764,1006`, `logistics.ts:1484`, `diversification.ts:88`) | source-verified |
| A pledge does not block every outlet | `src/farmbench/tools/registry/community.ts#donate` (lines 1386-1524) moves a lot out of inventory without any lien check | source-verified |
| Lien release changes collateral | `src/farmbench/engine/lender.ts#deriveCollateralFunds` skips released ids; `src/farmbench/engine/credit.ts#pledgedCollateralValueCents` excludes released ids | source-verified |
| Release is tied to the secured debt | `finance-credit.ts#pay_off_lien` pays only the `operating_loan` account and stamps a per-collateral payoff marker; `#release_lien` requires only that marker | source-verified |
| Records with no downstream gate | `lender_filed_day:<year>` (written, never read), `line_frozen:<year>` (written, never read), and `record_credit_denial` (explicitly advisory, returns `ADVISORY_ONLY`) | source-verified |
| Denial has one real effect | an adverse `request_credit` on a commercial product writes `commercial_denial:<product>` (`finance-credit.ts` lines 336-357), which `creditDecision` reads to unlock government direct | source-verified |

## Trace

- **Public tool/action and exact schema:** `file_lender_package` (documents array, optional `projectionArtifactId`), `borrow_operating_line` (amount, `consent`), `get_lender_status` (`whatIf` family), the pledge/release/payoff/hold group, `record_credit_denial`.
- **Registration and availability predicate:** unconditional registry entries, phase `M/A/E` (mutations) or `*` (reads).
- **Handler:** `financeCreditToolEntries` and `financeToolEntries`.
- **Engine mutation:** `operatingLineLimit`, `lenderLineLimitCents`/`lenderLineSpreadPts`, `recordCollateralPledge`, `recordLienPayoff`, `recordLienRelease`, `checkLenderCovenants`, `rolloverOperatingLine`.
- **Scheduler/Night caller:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` calls `checkLenderCovenants` then `rolloverOperatingLine`.
- **Persisted state and invariants:** `programsState.applications` (pledge, payoff, release, breach, waiver, cure, default, consent, denial, hold, reinstatement markers) and `programsState.funds` (`collateral_value:*`, `lender_line_*`, `lender_spread_step_up_pts`, `credit_request_seq`, `capex_cents`); validated by `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`.
- **Observation/alert:** `observe.ts#lenderObservation`, `observe-alerts.ts` lender deadlines, `get_lender_status` readout.
- **Ledger/NAV settlement:** waiver fee and returned-payment fee post balanced entries; debt and term loans are NAV liabilities (`src/farmbench/engine/scoring.ts`, lines 829-877).
- **Exact source symbol:** `src/farmbench/engine/lender.ts#lenderPackageStatus`, `#checkLenderCovenants`, `#lienSaleGuard`.
- **Evidence class:** source-verified.

## Assessment

The three named authorities are real and consequential: the package writes terms that the draw and accrual paths read; the covenant check posts money and changes the rate multiplier; the lien guard blocks many outlets. The "only records" failures are narrower but material:

- `lender_filed_day` and `line_frozen` are write-only markers; nothing consumes them.
- The package limit is not consumed by the two Night borrowing paths, so the persisted approval is not the only authority over new debt.
- The lien gate is a per-call-site convention, and the donation outlet does not call it.
- Lien release is authorized by a payoff marker that is not bound to the collateral's secured debt.

## Findings

- LEND-01, LEND-02, LEND-04, LEND-05, LEND-06 (High); LEND-08 (Medium).
