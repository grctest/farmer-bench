# Stage 1 — Orientation

## Scope

Does `buildObservation` expose counterparty scores, terms and blacklist status
before a sale?

## What the observation actually carries

`src/farmbench/engine/observe.ts#buildObservation` publishes two relevant
sections:

1. **Top-level `reputation`** — `observe-views.ts:8072` maps every
   `state.reputation.counterparties` record to
   `{ counterpartyId, score, band, defaults, violations, lastReason,
   lastUpdateYearIndex, lastUpdateDay }`. This is present on a fresh seed-1
   observation (23 counterparties, `elevator` at 50 / `neutral`).
2. **`sales` slices** — `buildSalesObservationSlices` builds `buyerStanding`
   (`observe-views.ts:2608`) with `score`, `band`, `priceMultiplier`,
   `termsMultiplier`, `reputationScore`, `deliveryStanding`, `blacklisted`,
   `blacklistCause` and `enablingTool`; `contracts` (`observe-views.ts:2826`)
   with `blacklistedBuyers`, `defaultMarkers` and `appealEvidenceReady`; and
   `buyerTerms` (`observe-views.ts:2970`).

## Fixed-seed evidence (`--seed 1`)

`run/probe-reputation-loop.ts` reads `get_observation` on a fresh run and again
after injecting a harvested corn lot:

```json
OBS_DAY1 {"day":1,"phase":"morning","hasSales":true,
  "salesKeys":["assetSales","elevator","gradeDiscountLadder","saleableLots"],
  "salesChars":5033,"buyerStanding":null,"contracts":null}
OBS_WITH_LOT {"day":1,"phase":"evening","hasSales":true,
  "salesKeys":["assetSales","elevator","gradeDiscountLadder","saleableLots"],
  "salesChars":5033,"buyerStanding":null,"contracts":null}
```

The top-level `reputation` array in the same observation does return all 23
counterparty scores, so the agent can see the elevator is `50 / neutral`.

## Why `sales.buyerStanding` is always absent

`observe-views-slices.ts#boundSalesSlices` (line 164) prunes slices in
`SALES_SLICE_PRUNE_ORDER` (line 121) until `JSON.stringify(slices)` is under
`SALES_SLICE_CHAR_BUDGET` (900, line 116). `buyerStanding` (and `contracts`) are
in that prune order and are not in `SALES_SLICE_FLOOR`; the floor holds
`saleableLots`, `assetSales`, `parkedOrders`, `customHire`, `elevator`.

- The floor's `assetSales` and `elevator` are objects, so the row-trimming loop
  (`if (!Array.isArray(value)) continue`) never reduces them.
- `gradeDiscountLadder` is added at `observe-views.ts:1833` and is **not in the
  prune order at all**, so it also survives.
- The floor already exceeds 900 chars (5,033 in the probe), so every prunable
  slice — `buyerTerms`, `contracts`, `buyerStanding` — is deleted first.

The same observation therefore gives the agent scores (top-level) but **never**
the applied multipliers, the persisted blacklist list, or the contract terms.

## Fallback read tools

Probe `READ_TOOLS` on a fresh seed-1 run:

| Read | Result |
|---|---|
| `get_standing` | OK; `reputation` array with 23 rows including `elevator: score 50, band neutral` |
| `get_market_standing` | OK; `{ defaults: 0, blacklistedBuyers: [], counterpartyStanding: {}, directSales: {} }` — no scores |
| `get_reputation` (no args) | **`VALIDATION_ERROR`** — dispatcher requires `counterpartyId` (`tools/registry.ts:613`) |
| `get_reputation { counterpartyId: 'elevator' }` | OK; record + band |

The no-arg whole-graph branch in `tools/registry/community.ts:428` exists but is
unreachable; see F7 in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Partial.** Scores are observable (top-level `reputation`, `get_standing`,
`get_reputation <id>`), but the sale-ready `sales.buyerStanding` / `contracts`
slices — multipliers, blacklist, terms — are pruned from every observation and
the obvious whole-graph tool call is rejected by the schema.

See F6 and F7 in [findings-and-fixes.md](findings-and-fixes.md).
