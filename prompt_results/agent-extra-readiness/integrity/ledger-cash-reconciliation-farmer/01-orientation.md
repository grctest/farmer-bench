# Stage 1 — Orientation

## Question

Do observation tools expose ledger balances and `finance.cashCents` before any posting?

## Intended contract

`lat.md/finance.md#Ledger` and `lat.md/validity.md`: cash is represented on the ledger and equality is observable.

## Evidence

- **Source-verified:** `src/farmbench/engine/observe.ts#buildObservation:2280-2286` includes finance/ledger views (live at `:676`); `src/farmbench/tools/input-schema-fallbacks.ts:439` is imported by `tools/registry.ts:12` so handler keys match published schemas.
- **Source-verified:** `src/farmbench/engine/ledger.ts#accountBalanceCents:203` and `#trialBalanceCents:270`/`#balanceSheetCents:290` provide read surfaces; `public/engine-finance.ts:143` exports them.
- **Runtime-probed:** seed-1 run start `ledgerCash === financeCash === 10,000,000` before any tool posting.

## Verdict

**Works.** No finding at this stage.
