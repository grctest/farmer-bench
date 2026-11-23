# Stage 4 — Night posting

This stage asks whether `patronageNight` really posts the distribution on the finance Night path rather than emitting a notice. **It does:** the function is composed into `createFinanceSystem`, computes a 0.5% payout on ledger sales at day 365, posts a balanced cash/`coop_patronage` entry, increments state equity and records a notice. Two material gaps remain: the posted cash never reaches any taxable-income measure, and no test exercises the night function at all.

## What works

- `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:19-97`) is a production caller of both `patronageSplitCents` (`:38`) and `coopPatronageCents` (`:36`) and is invoked at `src/farmbench/engine/finance-system.ts:107`, inside the `phase === 'night'` guard at `:83-87`. [[lat.md/finance-night#Night finance internals#Transfers and compliance]]
- It fires once per crop year: the guards `clock.day === 365`, a co-op seam, and `coop.lastPatronageYearIndex !== clock.yearIndex` (`transfers-night.ts:28-30`), with `lastPatronageYearIndex` stamped on both the paying (`:70`) and zero-payout (`:85-92`) branches.
- The cash half is real money: `applyEffects` posts `cash` debit / `coop_patronage` credit (`transfers-night.ts:39-60`), and `applyEffects` (`src/farmbench/engine/effects.ts:104-114,124-138`) rebuilds `finance.cashCents` from the ledger and re-runs `assertStateInvariants`. The equity half increments `coop.equityCents` and `cashPatronageCents` (`:61-72`) and a `COOP_PATRONAGE` notice is appended (`:73-83`).
- The payout is engine-controlled: eligible sales come from ledger balances (`transfers-night.ts:31-35`) and the rate is the literal `0.005` at `:36`; no tool argument can influence either.

## What is broken or missing for an AI agent

- **The cash half is not taxable when received.** The posting credits `coop_patronage` (`transfers-night.ts:52`), an `income` account in `CHART_OF_ACCOUNTS` (`src/farmbench/engine/ledger.ts:79`), but `measuredTaxIncomeCents` enumerates only `crop_sales`, `livestock_sales`, `other_income`, `gov_payments` and `custom_work` (`src/farmbench/engine/tax.ts:61-76`). `file_tax_return` uses that measurement (`src/farmbench/tools/registry/finance.ts:435-450`) and the annual audit repeats the same exclusion list (`src/farmbench/engine/finance/tax-audit-night.ts:46-51`). The persona's explicit check therefore fails even though `profitAndLossCents` does count all income accounts (`ledger.ts:237-248`). [[lat.md/finance#Obligations, tax, and bankruptcy]]
- **Ordering compounds the gap.** `taxAuditNight` runs at `src/farmbench/engine/finance-system.ts:105`, *before* `patronageNight` at `:107`, so even adding `coop_patronage` to the audit list would not catch a day-365 distribution filed earlier that same night.
- **No test covers the night path.** A repository-wide search finds `patronageNight` only in its definition and `finance-system.ts:107`; the co-op tests exercise only the split helper (`tests/unit/engine/lender-cooperative-label-constraints.test.ts:203-212`) and the capital-call/failure helpers (`tests/unit/tools/wave-c-coop.test.ts:193-262`). A regression that removes the cash posting would pass the current suite.
- The `COOP_PATRONAGE` notice (`transfers-night.ts:73-83`) is informational only; it is not how value reaches cash, equity or reputation.

## How to fix

- Add `coop_patronage` to `incomeAccounts` in `src/farmbench/engine/tax.ts:62-68` and to the audit's measured list in `src/farmbench/engine/finance/tax-audit-night.ts:46-51`, and move `taxAuditNight` after `patronageNight` in `src/farmbench/engine/finance-system.ts:105-107`; add a fixture asserting that a day-365 distribution raises `stateDerivedTaxPosition(state).incomeCents`.
- Add a Night integration test that calls `createFinanceSystem().run` at a day-365 night clock with a joined co-op and a `crop_sales` posting, asserting the cash delta, the `coop_equity`/`equityCents` deltas, the notice, a balanced ledger and idempotence on a second call.
- Keep the notice, but include the new balances so it doubles as an auditable reconciliation record.

## Evidence

Source-verified: `transfers-night.ts:19-97`; `finance-system.ts:83-87,105,107`; `effects.ts:104-114,124-138`; `ledger.ts:79,237-248,271-289`; `tax.ts:61-76`; `tax-audit-night.ts:46-51`; `tools/registry/finance.ts:435-450`; `lender-cooperative-label-constraints.test.ts:203-212`; `wave-c-coop.test.ts:193-262`. Fixed-seed `--seed 1` no-op probe completed 1460 ticks with no co-op seam; see folder README.
