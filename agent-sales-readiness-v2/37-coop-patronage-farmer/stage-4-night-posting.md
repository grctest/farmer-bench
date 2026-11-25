# Stage 4 — Night posting

The day-365 distribution must actually post cash and equity, exactly once per crop year, on the finance Night path. Current source does this and now has a regression test — both were v1 gaps.

## What works

- `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:42-120`) is composed in `createFinanceSystem` at `src/farmbench/engine/finance-system.ts:123`, with `taxAuditNight` deliberately run after it on the distribution day (`:119-126`). [[lat.md/finance-night#Night finance internals#Transfers and compliance]]
- Eligibility is ledger-derived (`crop_sales + livestock_sales` balances, `transfers-night.ts:54-58`) and the total uses `coopPatronageCents` at `:59`; the once-per-year guard is `coop.lastPatronageYearIndex !== clock.yearIndex` (`:53`) and the index is stamped at `:113`.
- Both legs are balanced postings through `applyEffects` (`:62-103`): cash/coop_patronage and coop_equity/owner_equity, with state equity and cash patronage incremented at `:104-115` and a notice at `:116-120`.
- The central path is now tested: `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:385` calls `patronageNight(state, ctx)` and `:395` calls it again to assert idempotence. This closes v1's "no test for patronageNight" finding.
- Patronage cash is taxable when received: `taxableIncomeIncludingPatronageCents` (`transfers-night.ts:23-39`, `coop_patronage` at `:30`) is used by `tax.ts:79,405` and `tax-audit-night.ts:53`; the Night audit order was moved in `finance-system.ts:119-126`. [[lat.md/finance#Obligations, tax, and bankruptcy]]

## What is broken or missing for an AI agent

- Posting happens only at `clock.day === 365` (`transfers-night.ts:51`), so a late season pivot into the co-op after day 365 cannot earn patronage; no read warns the agent of the cutoff (stage 1).
- Eligibility uses the full-year ledger balance, not deliveries earmarked for the co-op (stage 7), so "deliver grain to the co-op" is an accounting side effect of any sale.
- `coop_patronage` is now in the shared taxable-income list, but the shorter `measuredTaxIncomeCents` list in `src/farmbench/engine/tax.ts:62-68` still omits it; the two agree only because `tax.ts:79` takes the `Math.max`. A future refactor that drops the `max` would silently untax patronage again.

## How to fix

1. Expose the day-365 cutoff in the `coopPatronage` observation slice with a days-until field.
2. Collapse `measuredTaxIncomeCents` into `taxableIncomeIncludingPatronageCents` so there is one income list.
3. Couple eligibility to a co-op delivery record once a delivery tool exists. [[lat.md/finance-night#Night finance internals#Transfers and compliance]]

## Evidence

`transfers-night.ts:23-39,42-120`; `finance-system.ts:119-126`; `tax.ts:62-79,405`; `tax-audit-night.ts:53`; `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:25,385,395`. Source-verified; three EIO-blocked `--seed 1` probes. [[lat.md/finance-night#Night finance internals#Transfers and compliance]]
