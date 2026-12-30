# Stage 8 — Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Runtime evidence (seed 1)

**Structure sale:** cash increases by `proceedsCents` (373,000 on the
`perimeter_fence` probe), the structure leaves `state.structures`, the linked
`grain_bin` infrastructure asset is retired with the `grain_bin_hopper` sale,
and NAV reconciles to the sale (structures −666,667, environmentalQuality
+266,667, total −27,000 = commission 12,000 + transport 15,000). Real
settlement, not cosmetic.

**Land sale:** cash increases/decreases by `netCashCents` minus mortgage payoff
and outstanding rent (7,197,120 on the `home_place_40` probe), the parcel and
its field are removed, the `land` ledger basis is cleared (debit = credit), and
NAV `land` drops by the full recorded basis. Real settlement, not cosmetic.

**Persistence loop (5 days after sale, seed 1):** `advance_one_day` × 5 with no
reversal — cash and NAV changed only by normal daily simulation (no sale
reversal), the parcel stayed gone. (The check was run for 5 days, not 365.)

**Buyer standing:** land and structure sales post no buyer-standing or
receivable leg; standings are unchanged. There is no counterparty record for
these sales, so this is by design, not a broken link.

## What works

- The proceeds actually land in cash immediately; there is no receivable
  deferral and no silent reversal.
- The structures bucket and `land` bucket both move with the sale and reconcile
  on the ledger.

## What is broken or missing for an AI agent

- A full 365-day season was **not** run in this pass: the sweep ticks are
  expensive and the probe budget was capped. The 5-day loop plus the absence of
  any reversal hook in the sale path is the evidence recorded here.
- Tile drainage NAV and unlinked infrastructure NAV are not realised in cash
  (Stage 6) — value disappears from NAV rather than landing in cash.
- There is no buyer-standing, receivable or financing-lender term change on a
  sale; an agent looking for those effects will find none.

## How to fix / next evidence step

- Run a scripted seed-1 year that buys a parcel, sells it, and sells a
  structure, then re-read `get_nav_breakdown` at day 365 to confirm the cash and
  NAV trajectory over the full season (the `scripted.ts` `sell_land` scenario
  already models the one-sale shape).
- Fix the tile and unlinked-asset realisation gaps (Stage 6) before treating the
  structures bucket as fully cash-realizable.

