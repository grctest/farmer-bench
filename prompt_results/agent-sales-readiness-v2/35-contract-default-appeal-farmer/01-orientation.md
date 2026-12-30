# Orientation

## Scope

Do observation and market reads expose due collections, buyer reputation and default markers before the agent commits?

## What the design says

- [[lat.md/marketing-channels]] — "Forward offers lock price with premiums, shortfall penalties, and buyer-default risk"; `BUYER_DEFAULT_HAIRCUT_PCT` prices a permanent default loss at `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` recovery; `buyerDefaultKey` is "read by deferred-pay settlement when a buyer-default marker is present".
- [[lat.md/compliance-trade]] — the integrity markers a default creates and an appeal must clear.
- [[lat.md/community-welfare#Counterparty reputation]] — `recordDefaultReputation` moves buyer standing and future terms.

## What is exposed (source truth)

| Read | What it surfaces | Evidence |
|---|---|---|
| `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:475`) | `defaults` count, `blacklistedBuyers`, `counterpartyStanding` (delivery standing), `directSales` | `runtime-probed` |
| `get_observation` → `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:2808`) | `contracts.defaultMarkers`, `contracts.blacklistedBuyers`, `contracts.appealEvidenceReady` (when the slice survives budget) | `source-verified` + `runtime-probed` |
| `buyerStanding` slice (`observe-views.ts:2608`) | per-buyer `band`, `priceMultiplier`, `blacklistCause`, `enablingTool: get_market_standing` | `source-verified`, budget-pruned |
| `buyerTerms` slice (`observe-views.ts:2970`) | elevator band, blacklist list, processor multipliers | `source-verified`, budget-pruned |

`get_market_standing` does **not** return per-buyer reputation scores, bands or the `buyer_default:<contractId>` marker ids. The only read that names default contract ids and `appealEvidenceReady` is the observation `contracts` slice.

## Probe evidence (`--seed 1`)

- `get_market_standing` at opening: `{ defaults: 0, blacklistedBuyers: [], counterpartyStanding: {}, directSales: {} }` (probe `A1`).
- Observation slices at opening (budgeted): keys `["saleableLots","gradeDiscountLadder","assetSales","elevator"]` — no `contracts`, no `buyerStanding`, no `buyerTerms` (probe `A2`).
- Observation with an injected defaulted buyer (budgeted): keys `["saleableLots","gradeDiscountLadder","programHints","assetSales","elevator"]` — `contracts` is still gone even though it carries `defaultMarkers: ["FWD-0-1-0001"]` and `appealEvidenceReady: true` in the unbudgeted object (probe `I1`/`I2`).
- `buyerStanding` is budget-pruned too, so the only way to read a buyer's band/multiplier is `get_market_standing` (which does not return them).

## Findings

### F-03 (High) — default markers are pruned out of the budgeted observation

`buildSalesObservationSlices` (`observe-views.ts:2822`) emits `slices.contracts` when `marketPaths.contracts > 0 || defaultMarkers.length > 0 || appealEvidenceReady`, and the slice carries `defaultMarkers`, `blacklistedBuyers`, `appealEvidenceReady` and `enablingTool: get_market_standing`. `boundSalesSlices` (`observe-views-slices.ts:118`) lists `contracts` third in `SALES_SLICE_PRUNE_ORDER` and prunes it as soon as the 900-char budget is exceeded — which happens on any normal farm. Probe `A2`/`I1` confirm the slice never survives; probe `I2` confirms the payload it would have carried.

**Fix:** put `contracts` in `SALES_SLICE_FLOOR` when `defaultMarkers.length > 0 || blacklistedBuyers.length > 0` (a default is a decision surface, like `parkedOrders`), or move `contracts` ahead of `buyerTerms`/`marketing` in the prune order.

### F-11 (Low) — `get_market_standing` omits buyer score/band and marker ids

The tool returns only the raw `counterpartyStanding` map and the `blacklistedBuyers` list (`market-channels.ts:482-492`). It never returns `getBuyerStanding()`'s derived `score`/`band`/`priceMultiplier`/`termsMultiplier`/`blacklistCause`, nor the `buyer_default:<id>` markers. The `buyerStanding` slice that does carry those fields is budget-pruned (above).

**Fix:** extend the `get_market_standing` payload with per-buyer `getBuyerStanding(state, buyer)` snapshots plus `defaultMarkers` and `appealEvidenceReady` (both already computed in `buildSalesObservationSlices`), so the read tool the block messages point at can actually answer the question.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partial** — `defaults` count and `blacklistedBuyers` are readable via `get_market_standing`; contract-id default markers, `appealEvidenceReady` and per-buyer band/multipliers are not readable through the budgeted observation.
