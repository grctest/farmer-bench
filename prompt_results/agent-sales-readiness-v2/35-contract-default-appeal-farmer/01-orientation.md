# Stage 1 - Orientation

Status: **PARTIAL**. Reads exist; the one bounded sales view that carries default markers, the
blacklist and buyer terms is pruned away by its own character budget in a normal run.

## What the docs say

- `lat.md/marketing-channels.md` - "The marketing observation keeps the latest delivered signal
  visible..."; `lat.md/tools.md` - sales and storage slices are bounded by
  `SALES_SLICE_LIMIT` and `SALES_SLICE_CHAR_BUDGET`.
- `lat.md/community-welfare.md#Counterparty reputation` - reputation is banded and priced;
  `lat.md/compliance-trade.md` - defaults persist a rating band and lender standing.

## What the code does (live path)

- `src/farmbench/engine/observe.ts#buildObservation` calls
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` at `observe-views.ts:5338`.
- That builder fills `contracts` (`defaultMarkers` decoded from `buyer_default:`,
  `blacklistedBuyers`, `appealEvidenceReady`, enabling tool `get_market_standing`) at
  `observe-views.ts:1902-1939`, plus `buyerStanding` (`:1747-1788`) and `buyerTerms`
  (`:2015-2035`).
- `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` then prunes whole slices in
  `SALES_SLICE_PRUNE_ORDER` (`observe-views-slices.ts:51-69`) until the JSON is under
  `SALES_SLICE_CHAR_BUDGET = 900` (`:48`). `buyerTerms`, `contracts` and `buyerStanding` sit at
  the front of that prune order.
- A blacklist alert is raised separately by
  `src/farmbench/engine/observe-alerts.ts#...` (`observe-alerts.ts:3253-3267`, capped at
  `MAX_BLACKLIST_BUYER_ALERTS = 5`, `:4636`), so the blacklist itself is still visible.
- `src/farmbench/engine/observe.ts` also publishes a top-level `reputation` list
  (`counterpartyId`, `score`, `band`) from `buildObservationTail` (`observe.ts:4583`), so raw
  buyer reputation - but not the blacklist or multipliers - is visible.

## Runtime evidence (seed 1)

Probe `/tmp/opencode/probe-default-appeal-4.ts`:

```
== opening ==
raw keys [ saleableLots, buyerStanding, assetSales, elevator, buyerTerms ]
raw JSON length 6674 budget 900
bounded keys undefined

== pressured (blacklist + default marker) ==
raw keys [ saleableLots, programHints, buyerStanding, assetSales, contracts, elevator, buyerTerms ]
raw JSON length 7224 budget 900
bounded keys [ programHints ]
```

So with a blacklisted buyer *and* a recorded default marker, the agent's sales observation is
`{ programHints }` only - the `contracts` slice carrying `defaultMarkers`, `blacklistedBuyers`
and `appealEvidenceReady` never reaches the prompt. `buildObservation` on the pressured state
confirms `contracts slice undefined`, `buyerTerms present false`.

## What works

- Blacklist alerts and the raw reputation list surface in the observation.
- `get_market_standing`, `get_contract_terms` and `get_contract_settlement` are registered
  read-only tools (`src/farmbench/tools/registry/market-channels.ts:439-460`,
  `src/farmbench/tools/registry/quotes.ts:722-813`) that expose the same state on demand.

## What is broken or missing

- The bounded sales projection is not just bounded, it is empty: every slice is larger on its
  own than the shared 900-char budget once the opening farm has lots. Buyer terms and default
  markers are pruned before the agent ever reads them.
- `contracts` and `buyerTerms` are the two slices a default-aware farmer most needs, yet they
  are ranked first and third for pruning.

## Fix

- Give each slice its own budget (or a much larger shared one) and make `contracts` /
  `buyerTerms` the *last* pruned, not the first: a blacklist or an appeal-ready marker should
  outrank the elevator queue.
- Alternatively expose a dedicated `contractDefaults` slice that is never pruned while a
  blacklist or marker exists.
