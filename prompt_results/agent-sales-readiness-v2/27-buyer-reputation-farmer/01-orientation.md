# Stage 1 - Orientation: can the agent see counterparty scores, terms and blacklist before a sale?

**Intent (docs).** `lat.md/community-welfare.md#Counterparty reputation` says reputation adjusts
prices and terms per counterparty and is earned through sale behaviour; `lat.md/marketing-channels.md`
says every path prices from engine state; `lat.md/tools.md#Observations` says the observation
projects farm truth through `buildObservation`.

## What the code exposes

`src/farmbench/engine/observe.ts#buildObservation` assembles the view. The counterparty facts come
from two different places:

1. **`Observation.reputation`** (top level, not budgeted with sales) -
   `src/farmbench/engine/observe-views.ts` (`buildObservationTail`, lines 5411-5426) lists every
   persisted counterparty with `score`, `band`, `defaults`, `violations`, `lastReason` and the last
   update day. `Observation.regulatorStanding` comes from
   `src/farmbench/engine/reputation.ts#regulatorStandingView`.
2. **`Observation.sales`** (`SalesObservation`, optional) -
   `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` adds:
   - `buyerStanding.counterparties[]` with `score`, `band`, `priceMultiplier`, `termsMultiplier`,
     `reputationScore`, `deliveryStanding`, `deliveryMissPenaltyCents`, `blacklisted`,
     `blacklistCause` and `enablingTool: 'get_market_standing'` (lines 1747-1788);
   - `contracts` with `blacklistedBuyers`, `defaultMarkers`, `appealEvidenceReady` and
     `enablingTool: 'get_market_standing'` (lines 1902-1939);
   - `saleableLots[]` with persisted `grade`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`,
     dockage and `enablingTool: 'sell_spot'` (lines 1261-1366);
   - `buyerTerms` (elevator/processor multipliers) when an elevator score exists (lines 2015-2035).

The read tools are `get_reputation` (`src/farmbench/tools/registry/community.ts`, order 83),
`get_market_standing` (`src/farmbench/tools/registry/market-channels.ts`, order 80) and
`get_community` (order 84).

## Fixed-seed probe (`seed 1`, opening state, `buildObservation`)

```
salesSliceKeys: null
buyerStandingPresent: false
counterpartiesShown: []
reputationRows: 23
elevatorInReputationRows: true
contractsSlice: null
buyerTermsSlice: null
```

**Observation:** on a fresh opening the whole `sales` projection is absent even though the farm has
four inventory lots. The reason is the size budget:
`src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT` is `4` and
`#SALES_SLICE_CHAR_BUDGET` is `900` characters, and `#SALES_SLICE_PRUNE_ORDER` deletes
`buyerTerms`, `marketing`, `contracts`, `elevator`, `assetSales`, `buyerStanding`, `saleableLots` ...
in that order.

Measured in the same probe with `buildSalesObservationSlices(state, false)` (no budget): the
opening projection is **6,674 characters** across `saleableLots`, `buyerStanding`, `assetSales`,
`elevator` and `buyerTerms` - 7.4x the 900-character budget - and `buyerStanding` alone is **1,279
characters**, larger than the entire budget. It is therefore impossible for `buyerStanding` to
survive `boundSalesSlices` on a standard farm; the pruning deletes every slice and the projection
collapses to `undefined`. The `buyerStanding` rows (4-row cap, sorted alphabetically) would show
`agronomist`, `beekeeper`, `contractor`, `coop` first anyway - the `elevator` is the seventh key and
never in the first four.

So the *score/band* orientation is available (`Observation.reputation` has all 23 rows including
`elevator`), but the *terms, price multipliers and blacklist flags* - the exact facts this persona
needs before a sale - are usually not in the observation (finding F13).

## Tool-surface gaps

- `get_market_standing` (`market-channels.ts`, lines 442-461) returns only `defaults`,
  `blacklistedBuyers`, `counterpartyStanding` and `directSales`. It shows neither reputation score
  nor band, and its generated schema (`src/farmbench/tools/input-schema-fallbacks.json`) carries no
  `buyer` key, so the handler cannot even be scoped to the buyer being investigated.
- `src/farmbench/engine/observe-alerts.ts` (lines 3253-3267) raises a `contract:blacklist:<buyer>`
  alert only for entries in the persisted `blacklistedBuyers` list. A buyer blacklisted by score
  band gets no alert.

## Verdict and fixes

**Partial.** Scores and bands are observable; terms and blacklist status are not reliably in the
default observation.

- Keep `buyerStanding` out of the prune set (or reserve one slot as the opportunity slice does),
  and/or trim the saleable-lot row fields instead of deleting whole slices.
- Make `get_market_standing` return `score`, `band`, `priceMultiplier` and `termsMultiplier` per
  counterparty and accept an optional `buyer` filter.
- Emit the blacklist alert for band-caused blacklists too (see Stage 7).
