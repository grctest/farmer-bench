# Findings and fixes — apple orchard block

Run identity: seed 1, `standard`, `full`, 365 days (730 for bearing/removal). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior lead | Status | Evidence |
|---|---|---|
| Orchard must not be an annual `CROP_IDS` crop | Resolved | `apple` only in `PERENNIAL_PROFILES`; `isPerennialCropId` guard |
| Caller cannot supply bearing or yield override | Resolved | `establishBlock`/`harvestBlock` derive age and yield from block state; no override arg |
| Establishment posts once and rolls back on failure | Resolved | `establishBlock` validates before `postLedgerEntry`; `PERENNIAL-<fieldId>` structure |
| Removal must not refund undepreciated capital | Resolved | Salvage uses `structure.resaleValueCents`; same-year harvest charges it (`removeBlock`) |
| Advisory yield record must not fake history | Partially resolved | `perennialBlockFactor` filters `advisory` entries, but advisory rows still occupy the bounded history (AP-04) |

## Open findings (severity-ranked)

### AP-01 — The mandated annual thin has no bearing benefit (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts#thinFruit` sets `cropLoadPct`; `#perennialBlockFactor` applies only `if (load > profile.targetCropLoadPct) factor *= 1 − min(0.25, (load − target) * 0.005)`. A newly established block starts at `targetCropLoadPct`, and there is no bonus for a load below target.
- **Caller chain:** `thin_perennial_fruit` → `thinFruit` → `applyBlockWork` (32,000¢/ac).
- **Persisted before/after:** load 65 → caller value; factor unchanged for any value ≤ 65.
- **Ledger/NAV effect:** 32,000¢/ac cash out for no yield gain at or below target.
- **Exact fix:** make the factor reward the in-window thin at target (e.g., a ×1.05 baseline only when the season's thin was done) or drop the thin from the mandatory care matrix; keep the overload penalty.
- **Positive regression:** in-window thin at 65 → factor ≥ untrimmed. **Negative regression:** thin at 90 → penalty unchanged.

### AP-02 — Fruit lots have no holding-time or cold-chain consequence (Medium)
- **Evidence class:** source-verified.
- **Location:** `FRUIT_INSTANT_SALE_BASIS` (`holdingWindow: 'none'`, `holdingTimeDiscountCents: 0`) is stamped at harvest; `sellPerennialFruitLot` never reads a cooler or elapsed time; `advanceStoredCropQuality` has no branch for fruit lots without `storageQuality`.
- **Persisted before/after:** a lot held 300 days sells for exactly its harvest book value.
- **Exact fix:** if fruit holding is meant to be risky, add a bounded decay path keyed to harvest day and outlet; otherwise document explicitly that a delayed fruit sale is consequence-free (the current disclosure is on the lot but not in the care matrix).
- **Positive regression:** warm holding → lower value or refusal. **Negative regression:** instant sale unchanged.

### AP-03 — Disease pressure has no live acquisition path after establishment (Medium)
- **Evidence class:** source-verified.
- **Location:** `recordBlockDiseasePressure` (`src/farmbench/engine/perennial-blocks.ts`) has no caller outside its own module; disease arrives only from `orchardReplantSuccessorPressure` at `establishBlock` or from removal history. `blockStandHealth01` and the disease alert therefore read a value that cannot grow during the block's life.
- **Exact fix:** stamp disease from a live source (humid Nights at flowering, infected neighbour history, harvest quality) or remove the dormant field from the coverage matrix.
- **Positive regression:** a damp season raises disease and lowers the factor. **Negative regression:** a clean block stays at 0 and health 1.

### AP-04 — Advisory yield rows can evict real biennial history (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` appends an advisory entry and `slice(-MAX_BLOCK_YIELD_HISTORY)`; `boundedYieldHistory` (which protects real entries by dropping `skipped` first) is used only by the harvest backfill path, not by the advisory path.
- **Persisted before/after:** four real yearly scores → an advisory entry → the oldest real score is dropped, changing the biennial mean.
- **Exact fix:** trim advisory entries before real ones in `recordBlockYield`, or cap advisory rows separately.
- **Positive regression:** advisory never changes the biennial factor. **Negative regression:** real harvest history is unchanged by an advisory call.

### AP-05 — Winter injury uses the provisional hardiness table but no frost alert before the stamp (Low)
- **Evidence class:** source-verified.
- **Location:** `blockWinterInjuryPctForCold` reads `FROST_CROP_HARDINESS_C` (−2 °C for apple) and `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; the stamp happens on the cold Night, and `perennialBlockAlerts` reports it only afterwards.
- **Exact fix:** surface the forecast-based frost risk alert before the Night, as the harvest gate does for annuals.
- **Positive regression:** forecast −4 °C → pre-Night alert with the provisional disclosure. **Negative regression:** +2 °C → no alert.

## Non-findings (verified correct)

- `apple` is absent from `CROP_IDS` and cannot enter annual plant/harvest paths.
- Juvenile blocks are refused (`NOT_BEARING`) and the view states `bearsWithinHorizon: false` for a 365-day run.
- Missed prune costs ×0.85; overload costs up to ×0.75; the final factor is clamped 0.6..1.2.
- Owner-hour cap is enforced when the wellbeing seam exists (`OWNER_HOURS_EXCEEDED`).
- Harvest is once per field-year (guard survives removal), lot ids are unique, and skipped years are backfilled.
- `sample` grade is refused at every outlet and cleared only by paid disposal; liens block sale; flower lots cannot settle as fruit.
- Removal returns only carried structure resale, and same-year harvest cancels it.
