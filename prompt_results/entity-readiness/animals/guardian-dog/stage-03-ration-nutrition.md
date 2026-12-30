# Stage 3 — Ration and nutrition (good and bad)

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Catalog rates | `daily_feed_kg_per_head: 0.5`, `daily_water_l_per_head: 4`, feed list `["cattle-grain"]` | `catalog/data/animals/animals.json` | source-verified |
| No species ration table | `SPECIES_RATIONS` has no `guardian_dog` entry | `engine/livestock-ration.ts#SPECIES_RATIONS` | source-verified |
| Safe fallback | `evaluateRation` returns `{ completeness: 1, complete: true }` for an unknown species (no crash, no starvation, no mint) | `engine/livestock-ration.ts#evaluateRation` | source-verified |
| Feed action | `manage_livestock action=feed` requires an inventory lot whose product is in `animal.feed` (cattle-grain) or a ration product; debits the lot, credits `feedReserveKg`; no mint | `tools/livestock/registry-livestock.ts` (feed handler) | source-verified |
| Daily consumption | Tick computes `feedNeedKg = head * daily_feed_kg_per_head / 4` and `waterNeedL = head * daily_water_l_per_head / 4` per phase; insufficient reserves → health/mortality penalty | `engine/livestock-tick.ts#herdHasTickReserves`, `updateLivestock` | source-verified |
| Water | `waterSystemStatus` draws reserved water; 4 L/day per head; `water_yard` adds 40 L; `manage_livestock action=water` records the `water` care stamp | `engine/water-operations.ts#waterSystemStatus`; `species-husbandry.ts`; `registry-livestock.ts#waterLivestock` | source-verified |
| Manure output | `manureKgPerHead = animal.daily_manure_kg_per_head / 4` = 0.125 kg/phase = 0.5 kg/day | `engine/livestock-tick.ts` (`updateLivestock` call) | source-verified |
| No growth curve | `SPECIES_GROWTH_CURVES` has no guardian dog; `weightAtAgeKg`/`dailyGainCeilingKg`/`feedConversionAtWeight` return 0/0/+∞ safely | `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | source-verified |
| Underfeeding consequence | `feedSufficiency`/`waterSufficiency` feed `herdHasTickReserves`, health penalty and mortality; persisted in herd state | `engine/livestock-tick.ts#finalizeHerdTick` | source-verified |

## Trace

`feed` → inventory debit (cattle-grain @ 30¢/kg catalog) → `feedReserveKg` credit
→ tick consumes `0.5 kg/head/day` (0.125/phase) → `notes`/health maintain
`healthPct`; underfeeding reduces health via the tick discipline path. `water`
uses the water system supply; a yard with no water system gets 0 supply and the
tick raises a `STOCK_WATER_*` notice.

`manureKg` accrues at `0.5 kg/head/day` (see stage 10). The absence of a
`SPECIES_RATIONS` entry is deliberate and handled safely: `evaluateRation` returns
complete, so feeding the catalog's `cattle-grain` is accepted without inventing a
ration card or crashing.

## Gaps

- No ration-quality path for dogs (by design, no ration table), so the
  `outputMultiplier` is always 1 and no species-specific feed hazard applies.
  Not a defect for a non-producing working animal.
- `water_yard`'s water-reserve add is only bounded by the 1-day reserve rule on the
  generic `water` action, not on the chore; not a correctness defect.
