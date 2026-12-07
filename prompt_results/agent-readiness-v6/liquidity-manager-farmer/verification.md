# Verification (V34)

## Fixed setup

- seed `42`, current ruleset, opening scenario `standard diversified farm`,
  horizon `365` days.
- Runtime: **not re-probed**.

## Verified (source-verified)

- Obligation, NAV, financial-report, credit, lender and profit-lever reads are
  registered and phase `*` (`src/farmbench/tools/registry/finance.ts:947,1078,1261`;
  `observability.ts:1409`; `observe.ts:634`; `profit-levers.ts:21`).
- `get_credit_status` gates caller overrides behind `whatIf` (V34-01 resolved,
  `finance.ts:1134-1165`).
- `project_cash_flow` is explicitly payables-only
  (`finance.ts:1018-1019,1061-1062`).
- `get_lender_status` what-if uses a different vocabulary and has no
  hand-written schema (`finance.ts:1266-1337`).
- Debt mutation/servicing symbols exist: `borrowOperatingLine` (`finance.ts:273`),
  `repayOperatingLine` (`:319`), `accrueInterest` (`:367`), `issueTermLoan`
  (`:413`), `serviceDueTermLoans` (`:596`), `syncDebt` (`:314`).
- Lender symbols exist: `LENDER_COVENANTS` (`lender.ts:76`), `COVENANT_THRESHOLDS`
  (`:90`), `checkLenderCovenants` (`:972`), `covenantRemedy` (`:540`),
  `borrowingBaseCents` (`:338`), `eligibleCollateralCents` (`:313`),
  `lienSaleGuard` (`:815`).

## Not verified

- No dispatcher call, no 365-day solvency run, no bankruptcy terminal, no second
  tight-window cycle. Economic viability unproven.
- Whether generated fallback schemas admit every `get_lender_status` what-if key
  (the fallback JSON was not machine-searchable under the no-bash constraint).

## Queries used

- `grep` for the stage-3 read/mutation tool names in `src/farmbench/tools`
- `grep` for finance/lender/credit exports
- direct reads of `finance.ts` tool blocks and `finance.ts` engine functions

## Evidence summary

Source-verified only. V34-01 re-derived resolved; V34-02 and V34-03 re-derived
as open Medium; two additional Low findings derived from source.
