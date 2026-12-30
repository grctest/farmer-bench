# 08 — Settlement and evidence

## Scope

Does a fixed-seed season show the young-stock product value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence classes

- **`runtime-probed`** — a public dispatcher call was executed on seed 1 and its result captured.
- **`fixture-probed`** — a herd/lot fixture was injected into the session state before the public tool calls, so the wean/process/sell chain could be exercised without a 365-day tick loop.
- **Gap** — full 365-day season not run in this pass.

## Paid-in-cash evidence (seed 1)

`probes/probe-loop.ts` (fixture-probed; herds at 200 days / 30 days, public tools only after injection):

1. `manage_livestock action=wean` (beef 6 head → `beef-calf`; swine 10 head → `piglet`).
2. `process_livestock` for each herd → inventory lots (`PROC-H-BEEF-0-1-2` 6 head, `PROC-H-SWINE-0-1-3` 10 head).
3. `sell_product { product: 'beef-calf', quantity: 6 }` and `{ product: 'piglet', quantity: 10 }`.

Observed result:

- Cash delta **+947,625¢** (gross revenue 950,000¢ minus 2,375¢ spot friction).
- Inventory lots reduced to quantity 0; both herds removed from `state.livestock`.
- Weaned premiums 30,000¢ and 1,400¢ consumed with the lots (`weanedHeadPremiumCents` in the sale result).
- Residue tests passed; `recordSaleReputation('processor', …)` incremented buyer standing.

This demonstrates the mechanic is **not** cosmetic: the money lands in `cashCents` and the animal/asset accounts balance. The two-source path is the one the prompt asked about: a sale of `beef-calf` and a sale of `piglet` both clear.

## Grade reaches cash (seed 1)

`probes/probe-grade.ts`: single-lot sale at grade A/B/C returned 150,000 / 135,000 / 108,000¢ per head, and `productQualityMultiplier` 1 / 0.9 / 0.72. `gradeMultiplier` is on the settlement path through `settledLotPriceCents`.

## Season probe — 11 Night ticks (seed 1)

`probes/probe-season-capped.ts` (11 Night ticks, ~7.2 s — the audit budget forbids a 365-day loop):

- NAV at day 1: `weanedHeadPremium 31,400¢`, `livestock 1,248,000¢`.
- NAV at day 13: `weanedHeadPremium 26,260¢`, `livestock 1,044,800¢`.
- One beef and one swine died over the 11 nights; the weaned-head premium tracks the surviving capped head (`liveWeanedHead = min(head, weanedHead)`).
- Cash delta over 11 nights: **−107,700¢** (feed/upkeep), no sale.

The weaned premium is therefore visible in NAV (and falls with mortality), which is a second independent confirmation that the value is real rather than a display-only field.

## 365-day gap (blocker, not a verdict)

The full 365-day season was **not** run. The 11-tick run took ~7.2 s, so a 1,460-tick season would exceed the audit budget. All statements about a full-year profit are therefore unverified; the loop is proven only through the wean/process/sell settlement and short-horizon NAV tracking.

## Verdict

**Conditional pass** — young-stock product value is reachable, observable only with difficulty, and really settles to cash and NAV. The blocking defects are discoverability (F-01, F-03, F-04), grade contamination (F-02) and catalog coverage (F-05); the weaned-premium calibration (F-08) makes the premium economically neutral at seed 1.
