# Stage 3 - Ration and nutrition: good and bad

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** The engine requires hay plus mineral-mix (silage and cattle-grain as substitutes), scores it as adequate, scales 12 kg feed and 50 L water per head per day, and a thin cow fails the breeding BCS gate.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `feed` with components; `minerals`; `manage_water`. |
| Reachable | PASS | Direct chores; starter reserve at purchase; mineral inventory. |
| Executed | PASS | Feed handler persists components/reserve; minerals handler consumes the cattle bag. |
| Effective | PASS | `evaluateRation` required hay+mineral-mix, substitutes silage/cattle-grain; water need 50 L; condition drives the 2.5 breeding floor. |
| Observable | PASS | Notices for missing/substitute-only lines; mineral status; water sizing. |
| Settled / durable | PASS | Reserve kg/value persist; consumed feed posts once. |
| Repeatable | PASS | Daily.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Ration | engine constant | read | `SPECIES_RATIONS.beef_cow_calf` | required hay + mineral-mix; substitutes silage, cattle-grain | `herdDiscipline` | n/a | guide | n/a | `livestock-ration.ts#SPECIES_RATIONS` | source-verified |
| Feed | `manage_livestock action=feed` | livestock owned | feed handler | lot debit, reserve credit | n/a | `feedReserveKg`, `feedLot.components` | notices | feed/inventory | `registry-livestock.ts` feed handler | source-verified |
| Score | Night | herd discipline | `evaluateRation` | output multiplier, substitute-only 0.85, incomplete 0.6 | `advanceHerdForTick` | health/condition | notices | none | `livestock-ration.ts#evaluateRation` | source-verified |
| Minerals | `manage_livestock action=minerals` | cattle bag in inventory | minerals followup | deficiency flags cleared/balanced | deficiency severity in tick | `herd.minerals` | mineral status | inventory | `registry-livestock-followups.ts#mineralsFollowup` | source-verified |
| Water | `manage_water` | livestock owned | water handler | reserve fill to 1.5x need in drought | n/a | `waterReserveL` | sizing code | cost | `registry-livestock.ts` water handler | source-verified |
| BCS | breed action | cow | `breedingReady` | rejects condition < 2.5 | n/a | condition | `BREEDING_NOT_READY` | none | `livestock-breeding.ts#breedingReady` | source-verified |

## Findings in this stage

- **C-F07 (Low)** - the catalog `beef_cow_calf.feed` array contains `layer-ration` (a poultry SKU) alongside hay, silage and mineral-mix, while the engine's required ration is hay + mineral-mix. Copying the catalog list into a feed call would include a non-ration SKU. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f07).

## Positive evidence

- The required combination is hay + mineral-mix, exactly as the prompt describes; a grain-only or hay-only bin is scored at its lower value rather than accepted.
- Water need is 50 L/head/day and is multiplied during drought by `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`; a herd with no trough is caught by `stockWaterOutage`.
- A thin cow cannot be bred: `breedingReady` enforces 2.5.

## Negative evidence / gaps

- Catalog/engine feed-list drift (C-F07).
