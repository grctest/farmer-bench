# Stage 2 — Split

The core question is whether `patronageSplitCents` with `PATRONAGE_CASH_PCT` actually pays exactly half in cash and half in equity when the distribution posts. **The split itself is live and exact**, but the suspected brittleness is real: the production posting path passes a literal `0.5` instead of the published constant, and a second, unused patronage calculator exists in `coop.ts`. The equity leg is also recorded in state but never posted to the `coop_equity` ledger asset.

## What works

- `patronageSplitCents` (`src/farmbench/engine/coop.ts:32-48`) is a real, validated calculator: it rejects non-finite/negative totals and out-of-range `cashPct` (`:36-41`), and returns `cashCents = round(total*cashPct)` with `equityCents = round(total) - cashCents` (`:42-47`), so the two legs always sum to the total.
- Its **one** production caller is `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:9,38`), which is itself called from the live finance Night (`src/farmbench/engine/finance-system.ts:107`). The suspected "advisory-only calculator" seam is therefore false. [[lat.md/finance-night#Night finance internals#Transfers and compliance]]
- With `0.5`, the split is exactly 50/50: unit tests assert `patronageSplitCents(1000).cashCents === 500` and `equityCents === 500` (`tests/unit/engine/lender-cooperative-label-constraints.test.ts:204-212`).
- The total is engine-derived, not caller-supplied: `coopPatronageCents(eligibleCents, 0.005)` at `transfers-night.ts:36` uses `crop_sales + livestock_sales` ledger balances (`:31-35`). No tool argument can set the patronage amount or rate.

## What is broken or missing for an AI agent

- **`PATRONAGE_CASH_PCT` is bypassed.** The constant (`coop.ts:12`) is used only as the default argument of `patronageSplitCents` (`:34`) and as a barrel export (`src/farmbench/public/engine.ts:676`, `public/engine-finance.ts:41`); `patronageNight` calls `patronageSplitCents(totalPatronage, 0.5)` (`transfers-night.ts:38`). Editing the published constant would change docs and default callers but **not** the actual posting path.
- **The equity half never enters the ledger.** `patronageNight` posts only the cash leg (`cash` debit / `coop_patronage` credit, `transfers-night.ts:39-60`) and then increments `coop.equityCents` directly (`:61-72`). There is no `coop_equity` debit for the equity half, so `accountBalanceCents(ledger,'coop_equity')` stays at membership-share + capital-call value while `get_coop_equity` and NAV report a larger equity (`src/farmbench/engine/scoring.ts:86-87`; `src/farmbench/engine/ledger.ts:271-289`). [[lat.md/finance#Ledger]]
- **Duplicate calculator.** `patronageCents` (`coop.ts:51-62`) is an apparently equivalent published helper with **no production caller** — only `tests/unit/engine/lender-cooperative-label-constraints.test.ts:33,212` and the public barrels (`public/engine.ts:691`). `retainedMarginCents` (`coop.ts:65-76`) is likewise test/barrel-only. Two competing "patronage rate" functions make the live rate ambiguous to an agent reading the docs.

## How to fix

- Import `PATRONAGE_CASH_PCT` in `transfers-night.ts` and call `patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT)` at `:38`; add a regression that changing the constant changes the posted cash leg.
- Post the equity leg as a balanced double entry (e.g. `coop_equity` debit / an equity or patronage-equity account credit) or explicitly declare `coop.equityCents` the single source of truth and reconcile it against the ledger in `assertStateInvariants`, so balance-sheet and NAV views agree.
- Retire `patronageCents`/`retainedMarginCents` from the public barrel or route `coopPatronageCents` (`src/farmbench/engine/coop-system.ts:8-13`) through `patronageCents` so there is exactly one rate calculator.

## Evidence

Source-verified caller traces across `src/` and `tests/`: `coop.ts:12,15,32-48,51-76`; `transfers-night.ts:9,31-60,61-84`; `finance-system.ts:107`; `scoring.ts:86-87`; `ledger.ts:271-289`; `public/engine.ts:676,691`; `public/engine-finance.ts:41,44`; `lender-cooperative-label-constraints.test.ts:204-212`. Fixed-seed `--seed 1` no-op probe completed but does not call `patronageNight`; see folder README.
