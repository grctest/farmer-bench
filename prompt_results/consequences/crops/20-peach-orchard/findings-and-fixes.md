# Findings and fixes — peach orchard block

Run identity: seed 1, `standard`, `full`, 365 days (730 for bearing/removal). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior lead | Status | Evidence |
|---|---|---|
| Peach must not be an annual `CROP_IDS` crop | Resolved | `grape`/`peach` etc. only in `PERENNIAL_PROFILES`; `isPerennialCropId` |
| No caller bearing/yield override | Resolved | Derived from block state |
| Capital exit must not refund undepreciated cost | Resolved | `removeBlock` carried resale + same-year charge |
| Advisory yield must not fake biennial history | Partially resolved | Factor filters advisory, history still bounded-shared (PE-04) |

## Open findings (severity-ranked)

### PE-01 — The mandated annual thin has no bearing benefit (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts#thinFruit`; `#perennialBlockFactor` penalises only load above the 60% target. A block starts at 60.
- **Caller chain:** `thin_perennial_fruit` → `thinFruit` → `applyBlockWork` (30,000¢/ac).
- **Persisted before/after:** load 60 → 50; factor unchanged.
- **Exact fix:** reward the in-window thin at target or remove it from the mandatory matrix; keep the overload penalty.
- **Positive regression:** thin at 60 → factor ≥ unthinned. **Negative regression:** thin at 90 → penalty unchanged.

### PE-02 — Fruit lots have no holding-time or cold-chain consequence (Medium)
- **Evidence class:** source-verified.
- **Location:** `FRUIT_INSTANT_SALE_BASIS`; no cooler or elapsed-time read in `sellPerennialFruitLot`; no storage-quality branch for fruit.
- **Exact fix:** add bounded holding decay or document instant-sale as an accepted limitation in the care matrix.
- **Positive regression:** warm hold → lower value/refusal. **Negative regression:** instant sale unchanged.

### PE-03 — Disease pressure cannot accrue during the block's life (Medium)
- **Evidence class:** source-verified.
- **Location:** `recordBlockDiseasePressure` has no caller outside `perennial-blocks.ts`.
- **Exact fix:** stamp from a live source or drop the dormant field from the matrix.
- **Positive regression:** damp season raises disease. **Negative regression:** clean block stays 0.

### PE-04 — Advisory yield rows can evict real biennial history (Low)
- **Evidence class:** source-verified.
- **Location:** `recordBlockYield` uses `slice(-MAX_BLOCK_YIELD_HISTORY)` without the skipped-first trimming used by `boundedYieldHistory`.
- **Exact fix:** trim advisory rows before real ones.
- **Positive regression:** advisory never changes the biennial factor. **Negative regression:** real history unchanged.

### PE-05 — No forecast-based frost alert before injury (Low)
- **Evidence class:** source-verified.
- **Location:** injury is stamped on the cold Night; alerts report afterwards.
- **Exact fix:** forecast risk alert with provisional hardiness disclosure.
- **Positive regression:** −4 °C forecast → alert. **Negative regression:** +2 °C → none.

## Non-findings (verified correct)

- Not a catalog crop; annual paths cannot accept `peach`.
- Juvenile refusal with horizon disclosure.
- Missed prune and overload penalties, clamped factor.
- Owner-hour cap when wellbeing exists.
- Harvest once per field-year, unique lot, skipped backfill.
- `sample` refused everywhere with paid disposal; lien/unit guards.
- Removal returns carried resale only; same-year harvest cancels salvage.
