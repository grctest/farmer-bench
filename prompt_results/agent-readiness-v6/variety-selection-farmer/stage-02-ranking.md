# Stage 2 — Ranking

**Public tool/action:** `get_variety_ranking` (`*`), arguments accepted by the handler:
`crop`/`cropId`/`crop_id`, `remainingGdd`, `frostRisk`, optional `fieldId`/`field_id`.
Assumptions default to `remainingSeasonGddForDay(day)` and `seededFrostRiskForDay(seed, day)`.

**Verdict:** **partially functional.** The documented maturity/cold-risk tradeoff is live and
provably monotone, but the engine ranker takes neither a field nor a market destination, and no
ranking decision is persisted. The agent must perform the field/destination join manually.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `rankVarieties` discounts yield by `(1−maturityShortfall)×(1−coldRisk×0.5)` and sorts | source-verified | `src/farmbench/engine/varieties.ts#rankVarieties` L198-238 |
| `varietiesForCrop` filters the engine `VARIETIES` table by crop | source-verified | `varieties.ts#varietiesForCrop` L190-192 |
| Engine/catalog union ranker merges both sources and sorts by factor then id | source-verified | `varieties.ts#rankVarietiesCanonical` L279-327 |
| `SEASON_GDD_PER_DAY = 12` matches phenology `CALIBRATED_DAILY_GDD = 12` | source-verified | `varieties.ts` L244; `phenology.ts` L15 |
| Catalog ranker uses maturity×15 GDD need; early SKUs win late/under frost | source-verified | `src/farmbench/catalog/varieties.ts#rankCatalogVarieties` L227-284 |
| Live production callers of the canonical ranker: observe read + planting result | source-verified | `observe.ts#get_variety_ranking` L1632; `registry-work-order-planting.ts` L1747 |
| Ranking read publishes per-field soil multiplier, not a destination input | source-verified | `observe.ts` L1599, L1644-1650, L1664-1683 |
| No persisted ranking-decision seam found | source-verified | grep of `rankVarieties*` callers: only 4 call sites, none writes a decision record |

## Complete trace

- **Exposed.** Single registry entry `get_variety_ranking` (observe.ts L1586). Provider schema
  advertises `crop`, `crop_id`, `field_id`, `remainingGdd`, `frostRisk` (fallback table JSON and
  `COMMON_TOOL_ARG_KEYS`), so the persona can express every documented argument
  (source-verified).
- **Reachable.** Phase `*`, no availability predicate; no enabling tool, cash or inventory
  needed (source-verified).
- **Executed.** `rankVarietiesCanonical` derives `day = state.clock.day` when absent, computes
  remaining GDD from the canonical 12 GDD/day path and frost risk from the seeded same-day
  forecast, then ranks engine `VARIETIES` and catalog SKUs together (varieties.ts L288-326).
  The read applies the field soil-class multiplier after sorting (observe.ts L1644-1650).
- **Effective tradeoff (source arithmetic).** For corn:
  `corn-95rm` (gdd 1250, cold 0.7, factor 0.92), `corn-105rm` (1400/0.5/1.0),
  `corn-115rm` (1550/0.35/1.06). At `remainingGdd = 2940` (day 120) all three are fully
  mature, so `corn-115rm` ranks first at 1.06. At `remainingGdd = 1200`, the 115RM variety
  shortfalls `(1550-1200)/1550≈0.226` → factor `1.06×0.774≈0.820`; the 95RM variety shortfalls
  `(1250-1200)/1250=0.04` → `0.92×0.96≈0.883`, so the early variety wins. Under `frostRisk=1`,
  cold-risk penalties are `0.5×(1−coldTolerance)`, again favoring the cold-tolerant early
  variety. The advertised maturity/cold tradeoff is therefore real and monotone
  (source-verified arithmetic; not a runtime claim).
- **Observable and recoverable.** `UNKNOWN_CROP`, `UNKNOWN_ID`, `VALIDATION_ERROR` carry reasons
  as in stage 1. The result includes `assumptions` so the agent can see which GDD/frost numbers
  were used (source-verified).
- **Settled and durable.** No decision is persisted. The planting tool independently re-ranks
  (`rankVarietiesCanonical` at planting-result L1747) and persists only the *chosen* variety
  via `varietyEffect` (stage 4). This is the still-open VS-01 (source-verified).
- **Repeatable and economical.** Reads are free and deterministic for a fixed seed/day/field.

## Finding pointer

- **VS-01 (Medium)** — engine ranker has no field or destination input; no persisted decision;
  field soil class enters only at the tool layer. See findings-and-fixes.md.

## Notes / limitations

- Destination prices arrive from `get_market_offers` as a separate read; nothing in the ranking
  tool or engine consumes them. This matches the design note in the prompt ("do not claim the
  ranking itself consumes destination state") but limits the persona's "rank against market
  destination" edge to manual reasoning (source-verified).
- No dispatcher probe; the tradeoff arithmetic is source-derived, not a demonstrated call.
