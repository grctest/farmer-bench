# Findings and fixes — grape vineyard block

Run identity: seed 1, `standard`, `full`, 365 days (730 for bearing/removal). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior lead | Status | Evidence |
|---|---|---|
| Vineyard must not be an annual `CROP_IDS` crop | Resolved | `grape` only in `PERENNIAL_PROFILES`; `isPerennialCropId` |
| No caller bearing/yield override | Resolved | Age and yield derived from block state |
| Capital exit must not refund undepreciated cost | Resolved | `removeBlock` credits carried resale; same-year harvest charge |
| Advisory yield must not fake biennial history | Partially resolved | Factor filters advisory, but rows occupy the bounded history (GR-04) |

## Open findings (severity-ranked)

### GR-01 — The mandated annual thin has no bearing benefit (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts#thinFruit`; `#perennialBlockFactor` penalises only `load > targetCropLoadPct` (70) and gives no credit below it. A block starts at 70.
- **Caller chain:** `thin_perennial_fruit` → `thinFruit` (26,000¢/ac).
- **Persisted before/after:** load 70 → 60; factor unchanged.
- **Exact fix:** reward the in-window thin at target (baseline bonus) or drop it from the mandatory matrix; keep the overload penalty.
- **Positive regression:** thin at 70 → factor ≥ unthinned. **Negative regression:** thin at 95 → penalty unchanged.

### GR-02 — Fruit lots have no holding-time or cold-chain consequence (Medium)
- **Evidence class:** source-verified.
- **Location:** `FRUIT_INSTANT_SALE_BASIS` stamped at harvest; `sellPerennialFruitLot` reads no cooler or elapsed time; no storage-quality branch for fruit.
- **Persisted before/after:** a lot held 300 days sells for its harvest book value.
- **Exact fix:** add a bounded holding decay or document the instant-sale basis in the care matrix as an accepted limitation.
- **Positive regression:** warm hold → lower value/refusal. **Negative regression:** instant sale unchanged.

### GR-03 — Disease pressure cannot accrue during the block's life (Medium)
- **Evidence class:** source-verified.
- **Location:** `recordBlockDiseasePressure` has no caller outside `perennial-blocks.ts`; disease only arrives from a prior block's removal history at establishment.
- **Exact fix:** stamp disease from a live source or remove the dormant field from the coverage matrix.
- **Positive regression:** damp flowering season raises disease. **Negative regression:** clean block stays 0.

### GR-04 — Advisory yield rows can evict real biennial history (Low)
- **Evidence class:** source-verified.
- **Location:** `recordBlockYield` appends advisory entries with `slice(-MAX_BLOCK_YIELD_HISTORY)`; the protection used by the harvest backfill (`boundedYieldHistory`) is not applied.
- **Exact fix:** drop advisory rows before real rows when trimming.
- **Positive regression:** advisory never changes the biennial factor. **Negative regression:** real history unchanged.

### GR-05 — No forecast-based frost alert before injury (Low)
- **Evidence class:** source-verified.
- **Location:** `blockWinterInjuryPctForCold` stamps on the cold Night; `perennialBlockAlerts` reports only afterwards.
- **Exact fix:** surface a forecast frost-risk alert with the provisional hardiness disclosure before the Night.
- **Positive regression:** −4 °C forecast → alert. **Negative regression:** +2 °C → none.

## Non-findings (verified correct)

- Not a catalog crop; cannot enter annual paths.
- Juvenile refusal with horizon disclosure.
- Missed prune and overload penalties, clamped factor.
- Owner-hour cap when the wellbeing seam exists.
- Harvest once per field-year (guard survives removal), unique lot ids, skipped-year backfill.
- `sample` refused everywhere with paid disposal; lien and unit guards.
- Removal returns carried resale only; same-year harvest cancels salvage.
