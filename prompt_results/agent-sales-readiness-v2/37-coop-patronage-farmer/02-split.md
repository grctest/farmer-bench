# Stage 2 — Cash/equity split

*Does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half in cash
and half in equity?*

## Design intent

- `lat.md/community-welfare.md:37`: `COOP_PATRONAGE_CENTS_PER_BU` is 5 cents/bu
  and `PATRONAGE_CASH_PCT` "pays half the patronage in cash".
- `lat.md/community-welfare.md:37`: both legs credit the `coop_patronage` income
  account and are taxable on receipt.
- `lat.md/finance-night.md:39`: patronage runs on day 365 before the tax audit
  so cooperative cash is part of measured income.

## Source-verified

- Constant: `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT = 0.5` (line 10).
- Splitter: `src/farmbench/engine/coop.ts#patronageSplitCents` (line 68) —
  `cashCents = Math.round(totalCents * cashPct)`,
  `equityCents = Math.round(totalCents) - cashCents`, so the two legs always
  sum to the total.
- Rate: `src/farmbench/engine/coop.ts#COOP_PATRONAGE_CENTS_PER_BU = 5` (line 19);
  `src/farmbench/engine/coop-system.ts#coopPatronageCents` (line 57) delegates
  to `patronageCents` and lets the caller pass no private rate.
- **Live posting caller:** `src/farmbench/engine/finance/transfers-night.ts#patronageNight`
  (line 78) calls
  `patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT)` (line 103). The
  split is not advisory.
- **Live preview caller:** `src/farmbench/tools/registry/community.ts#deliver_to_coop`
  calls `patronageSplitCents(patronageCents(conformingBushels, COOP_PATRONAGE_CENTS_PER_BU))`
  to report `patronagePendingCents` with `patronageSettlement: 'year_end'`.

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt`:

- `deliver_to_coop` for 5,000 conforming bushels returned
  `patronagePendingCents = { cashCents: 12500, equityCents: 12500, totalCents: 25000 }`
  and `patronageSettlement: "year_end"`. It did **not** pay at delivery — only
  recorded `deliveredBushels: 5000`.
- On day 365 Night, `patronageNight` posted the two ledger legs:

  | Memo | Debit | Credit |
  |---|---|---|
  | `Cooperative patronage (cash)` | `cash` 12,500 | `coop_patronage` 12,500 |
  | `Cooperative patronage (allocated equity)` | `coop_equity` 12,500 | `coop_patronage` 12,500 |

- State after: `cashPatronageCents: 12500`, `equityCents: 122500` (110,000 before
  + 12,500 equity leg), `patronizedBushels: 5000`, `lastPatronageYearIndex: 0`.
- Notice: `Cooperative patronage: 12500c cash, 12500c equity`.

## What works

- The split is exactly 50/50 (12,500c / 12,500c of a 25,000c distribution).
- The same `PATRONAGE_CASH_PCT` constant is used by the posting path.
- Both legs post to `coop_patronage`, so taxable income rises by the full
  25,000c (see Stage 4).
- The delivery records bushels only; the single year-end payer prevents double
  payment.

## What is broken or missing for an agent

- No functional defect found on this stage. The suspected advisory-only seam
  does **not** apply to `patronageSplitCents`: it is called by `patronageNight`.

## Fix summary

None required on this stage.
