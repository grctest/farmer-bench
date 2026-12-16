# Stage 6 — Tool route

**Question:** do `open_option` and `settle_option` dispatcher actions mutate real
state and post cash?

## What the source shows

- `open_option` (`src/farmbench/tools/registry/advanced-systems.ts`) resolves the
  listed series, prices the premium from the engine close, computes margin for a
  short, and posts:
  - long: `marketing` debit / `cash` credit for the premium;
  - short: `cash` debit / `marketing` credit for the premium, plus
    `margin` debit / `cash` credit for the posted margin;
  - an exchange fee through `postExchangeFee` with once key
    `option-exchange-fee:<id>:open`.
  It appends the position to `state.options.positions` and recomputes cash from
  the ledger.
- `settle_option` prices at the engine close, derives exercise from moneyness,
  posts settlement cash and any margin release, charges the settlement fee with
  once key `option-exchange-fee:<id>:settle`, and replaces the position with the
  settled record.
- Both are registered in the standard registry and reachable through the
  dispatcher.

## Verdict

**Works.** Real state mutation and cash postings on both routes.

## Evidence

Source-verified: `tools/registry/advanced-systems.ts` (`open_option`,
`settle_option`).
