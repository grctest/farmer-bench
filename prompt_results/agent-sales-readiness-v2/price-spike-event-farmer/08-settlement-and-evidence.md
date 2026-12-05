# 08 · Settlement and evidence — does the bumped price land in cash / receivables / NAV / standing?

**Verdict: Settlement PASS; bumped-price landing FAIL at spot, PASS via limit/futures** `[source-verified]`

## Landing mechanics (shared choke point)

`sellSpotLot` (`engine/markets.ts:802-978`): consumes inventory, posts balanced
ledger (cash or receivables debit; `crop_sales` credit gross; drying debit),
updates `finance.cashCents`, syncs linked forage lots. Tools then call
`recordBuyerSale` (`engine/buyer-standing.ts:158-164`) moving buyer standing
that feeds future multipliers (`:130-132`). NAV picks proceeds up in the single
fold (`engine/scoring.ts:767`); unsold inventory stays at book, so a spike's
NAV effect pre-sale is nil. Invariants: `assertMarket`
(`engine/state/invariants.ts:1579-1619`).

## Where the bump lands / doesn't

| Outlet | Bumped close settles? | Mechanism |
|--------|----------------------|-----------|
| `sell_spot`, `settle_elevator`, `sell_direct`, coop, specialty | **No** (above book) | `settledLotPriceCents` min(book, gradeAdj) — `market-sale-paths.ts:609-612` |
| Night limit fill | Yes (raw close) | `market-system.ts:1631-1642` + 2× cap — parity defect |
| Futures close/expiry | Yes (blended mark) | `futuresMarkPriceCents` — `markets.ts:633-662` |
| Forward (fixed) | Locked at signing | `marketing-contracts.ts:544` |
| HTA unpriced / basis / min-price | Yes, delivery-day | `marketing-contracts.ts:1049-1062` |

## Evidence quality

- No committed baseline scenario arms or rolls a `price_spike`
  (`docs/reference/scripted-year-baseline.json` mechanic list has no spike
  scenario) `[committed-artifact]` — bump-to-cash is **[source-verified] only**,
  and seed-1 occurrence was not probed (operator override).
- Lat asserts the intended behaviour ("Event spikes are applied to the
  unshocked close", `lat.md/events-markets.md:15`) `[historical]` — true in
  code; the missing half is that spot settlement then caps the result at book.

## Cosmetic?

The event, notice, multiplier and futures/limit price effects are real. At the
primary sale outlet the *proceeds* effect is cosmetic whenever the bumped close
exceeds lot book — which, for harvest lots booked at catalog base, is whenever
the spike fires on a near-base close. F-01 is the fix.
