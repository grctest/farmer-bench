# Stage 3 - Ration and nutrition (good and bad)

**Verdict: partial.** The species has no `SPECIES_RATIONS` or `SPECIES_GROWTH_CURVES` entry and the feeding path handles that safely (complete-ration default, zero growth, no crash). Feed is cattle-grain from the catalog, water is sized from the catalog, and manure accrues. Practical friction: feed is integer kilograms only, so a 0.5 kg/day dog must be fed in 1 kg batches.

## What the brief expects

- Ration cattle-grain at 0.5 kg/day and 4 L/day water; no `SPECIES_RATIONS` and no `SPECIES_GROWTH_CURVES` entry; feeding handles the missing table without minting feed, crashing or treating it as starved.
- Good practice is the measured ration and fresh water; underfeeding/water deprivation degrades health and working capacity.
- Manure 0.5 kg/day persisted as an output of that feed.

## What the source does

- **No ration card:** `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` has no dog entry. `#evaluateRation` returns `{completeness: 1, complete: true, outputMultiplier: 1}` for an unknown species, so the ration gate never blocks and never invents a missing component.
- **Feeding:** `manage_livestock action=feed` (`registry-livestock.ts#feedLivestock`) requires a `kg` inventory lot whose product is in the animal's catalog feed list (`cattle-grain`) or a ration product, an integer `quantityKg > 0`, and no stock-water outage. It adds to `feedReserveKg`/`feedReserveValueCents` and records a `feed` care task.
- **Daily consumption:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` reads `daily_feed_kg_per_head` from the catalog, divides by 4 per tick, and `src/farmbench/engine/livestock.ts#updateLivestock` debits the physical reserve and applies sufficiency to health/mortality.
- **No growth curve:** `livestock-growth.ts#SPECIES_GROWTH_CURVES` has no dog entry. `#weightAtAgeKg` returns 0, `#dailyGainCeilingKg` returns 0 and `#feedConversionAtWeight` returns `Infinity`; `finalizeHerdTick` skips gain when `GROWTH_RATIO` has no species entry, so nothing divides by the infinite FCR.
- **Water:** 4 L/head/day from the catalog. `manage_livestock action=water` (fill) needs a `water_system` structure and can top at most one current-day need; `water_yard` is the yard-specific paid alternative.
- **Manure:** `updateLivestock` adds `head * daily_manure_kg_per_head / 4` every tick, so 0.5 kg/head/day persists on `HerdState.manureKg`. The storage baseline `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.guardian_dog.manureKgPerHeadPerDay` is 0.5, kept equal to the catalog value.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Night/tick caller | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Buy feed | `order_input` (cattle-grain) | input market tool | input-market handler | inventory lot | - | `InventoryLotState` | quote | cash -> inventory | source-verified |
| Feed | `manage_livestock action=feed` | order 81, `M/A/E`, livestock > 0 | `#feedLivestock` | reserve up, care task | daily consumption in tick | `feedReserveKg`, `feedReserveValueCents` | `get_herd_status` care ages | feed/cash or inventory debit | source-verified |
| Consume | - | - | `updateLivestock` | reserve down, sufficiency, health/mortality | `advanceHerdForTick` (Night + daily) | `feedReserveKg`, `healthPct`, `tickMortalityDebt` | starvation notices | mortality write-off | source-verified |
| Water | `manage_livestock action=water` / `manage_water` / `water_yard` | water system or yard chore | `#waterLivestock`, `#performSpeciesChore` | `waterReserveL`, care `water` | daily consumption | `waterReserveL` | resizes / alerts | fee or labour ledger | source-verified |
| Manure | - | - | `updateLivestock` | `manureKg += head * 0.125` per tick | every tick | `HerdState.manureKg` | manure readouts | none until removed | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| No dog entry in `SPECIES_RATIONS` | source-verified | `livestock-ration.ts:52-89` |
| Unknown species evaluates as complete | source-verified | `livestock-ration.ts#evaluateRation` |
| No dog entry in `SPECIES_GROWTH_CURVES`; missing curve returns 0/Infinity safely | source-verified | `livestock-growth.ts:47-161,179-231` |
| Feed uses catalog 0.5 kg/head/day and integer `quantityKg` | source-verified | `animals.json`, `#feedLivestock` |
| Manure accrues at 0.5 kg/head/day | source-verified | `livestock-tick.ts:1650`, `updateLivestock` |
| Guard dog manure baseline is 0.5 kg/day | source-verified | `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` |

## Findings

- No crash or feed mint from the missing ration/growth entry.
- **GD-21 (Medium):** dog manure is produced but cannot be applied as nutrients (see stage 10).
- **Low:** feed granularity is whole kilograms while the daily need is 0.5 kg; an agent must alternate feed days. This is engine-wide, not dog-specific, but it is real agent friction.
- **Low:** manure accrues from head count even when feed sufficiency is zero, so the feed-in/manure-out mass balance is not strict. Engine-wide simplification; noted for stage 10.
