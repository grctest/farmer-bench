# Findings and fixes — strawberry planting block

Run identity: seed 1, `standard`, `full`, 365 days (730 for second-season). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior lead | Status | Evidence |
|---|---|---|
| Strawberry must not be an annual `CROP_IDS` crop | Resolved | `strawberry` only in `PERENNIAL_PROFILES`; `isPerennialCropId` |
| No caller bearing/yield override | Resolved | Derived from block state; no override arg |
| Capital exit must not refund undepreciated cost | Resolved | `removeBlock` carried resale + same-year charge |
| Provisional haircut must be disclosed and unremovable | Resolved | Lot carries `provisional*` fields; sale reads haircut value and reports the unhaircut value |
| Advisory yield must not fake biennial history | Partially resolved | Factor filters advisory, history still shared (ST-04) |

## Open findings (severity-ranked)

### ST-01 — The mandated annual thin has no bearing benefit (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts#thinFruit`; `#perennialBlockFactor` penalises only load above the 75% target. A block starts at 75.
- **Caller chain:** `thin_perennial_fruit` → `thinFruit` → `applyBlockWork` (18,000¢/ac).
- **Persisted before/after:** load 75 → 65; factor unchanged.
- **Exact fix:** reward the in-window thin at target or remove it from the mandatory matrix; keep the overload penalty.
- **Positive regression:** thin at 75 → factor ≥ unthinned. **Negative regression:** thin at 95 → penalty unchanged.

### ST-02 — Fruit lots have no holding-time or cold-chain consequence (Medium)
- **Evidence class:** source-verified.
- **Location:** `FRUIT_INSTANT_SALE_BASIS`; no cooler or elapsed-time read in `sellPerennialFruitLot`; no storage-quality branch for fruit.
- **Exact fix:** add bounded holding decay or document instant-sale as an accepted limitation in the care matrix.
- **Positive regression:** warm hold → lower value/refusal. **Negative regression:** instant sale unchanged.

### ST-03 — Disease pressure cannot accrue during the block's life (Medium)
- **Evidence class:** source-verified.
- **Location:** `recordBlockDiseasePressure` has no caller outside `perennial-blocks.ts`.
- **Exact fix:** stamp from a live source or drop the dormant field from the matrix.
- **Positive regression:** damp season raises disease. **Negative regression:** clean block stays 0.

### ST-04 — Advisory yield rows can evict real biennial history (Low)
- **Evidence class:** source-verified.
- **Location:** `recordBlockYield` uses `slice(-MAX_BLOCK_YIELD_HISTORY)` without the skipped-first trimming used by `boundedYieldHistory`.
- **Exact fix:** trim advisory rows before real ones.
- **Positive regression:** advisory never changes the biennial factor. **Negative regression:** real history unchanged.

### ST-05 — The provisional haircut is a flat register tolerance, not a calibrated band (Low)
- **Evidence class:** source-verified.
- **Location:** `FAST_BEARING_PROVISIONAL_HAIRCUT_PCT = 50` and `fastBearingProvisionalHaircutPct` read `SOURCE_REGISTER` tolerance (`tolerancePct: 50`, source `user_supplied_perennial_plan_estimate`, confidence `low`, `src/farmbench/catalog/source-register.ts`). The same 50% applies to yield and price jointly.
- **Exact fix:** split yield and price uncertainty into separate documented bands when a variety trial exists; until then keep the disclosure explicit in the sale data.
- **Positive regression:** a sourced tolerance changes the haircut only through the register. **Negative regression:** no caller-supplied haircut is accepted.

### ST-06 — No forecast-based frost alert before injury (Low)
- **Evidence class:** source-verified.
- **Location:** injury is stamped on the cold Night (hardiness −1 °C, provisional); alerts report afterwards.
- **Exact fix:** forecast risk alert with provisional hardiness disclosure.
- **Positive regression:** −4 °C forecast → alert. **Negative regression:** +2 °C → none.

## Non-findings (verified correct)

- Not a catalog crop; annual paths cannot accept `strawberry`.
- First-year bearing is allowed only after the establishment day and bears within a 365-day run.
- Missed prune and overload penalties, clamped factor.
- Owner-hour cap when wellbeing exists.
- Harvest once per field-year, unique lot, skipped backfill.
- `sample` refused everywhere with paid disposal; lien/unit guards.
- Provisional haircut cannot be removed or relabelled: sale pays `lot.valueCents` and only reports the unhaircut value.
- Removal returns carried resale only; same-year harvest cancels salvage.
