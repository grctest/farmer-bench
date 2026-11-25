# Stage 2 — Triggering (feed-hazard auditor)

## Stage verdict

**Partially functional.** Specific hazard codes are produced for moldy/suspect feed, abrupt switches, copper mismatch and species cross-use, but feed-time `moldRisk` is caller-supplied rather than derived from the persisted lot.

## Scope

`manage_livestock action=feed` with `inventoryLotId`, integer `quantityKg`, optional `components`, `rationId`, `transitionDays` and `moldRisk`; verify dangerous ingredients, abrupt switches, species-cross-use and copper mismatch produce specific outcomes.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, action table in `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| Provider schema / aliases | Closed generated schema; action aliases resolved by `stringArg`/`numberArg` with snake_case variants in `registry-livestock.ts` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` + `src/farmbench/tools/registry.ts#validationSchemaFor` | source-verified |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` computes `abrupt` from `transitionDays < 7` and calls `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` | source-verified |
| Engine mutation | Health cut, dairy product dump, `feedQuality`, `feedLot`, inventory decrement in `feedLivestock:469-562` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` re-checks persisted lot at Night | source-verified |
| Persisted state / invariants | `feedLot`/`feedQuality` on `LivestockHerd`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | Result data carries `feedHazardCode`, `hazard`, `hazardNote`; `get_observation` does not publish a feed-hazard alert | source-verified |
| Ledger / NAV / scoring | Value factor discounts credited feed value; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads resulting herd value | source-verified |

## Positive path

Feeding a moldy lot with `moldRisk:'moldy'` returns code `MYCOTOXIN_RISK` (health −8, value ×0.4, dairy products zeroed); `suspect` gives +2/−0.7; sheep fed cattle mineral returns `COPPER_TOXICITY`; abrupt switch returns `ACIDOSIS_RISK`; off-card product returns `SPECIES_CROSS_USE`. A 7-day `transitionDays` suppresses the acidosis penalty.

## Negative / guard path

`assessFeedHazard` receives `moldRisk` from the caller (`registry-livestock.ts:400-403`); declaring `'none'` on a visibly moldy lot avoids the immediate health cut and milk dump. The night tick still detects persisted `moldy grain`, dampness, spoilage, wet-holding breach or sheep/copper mismatch, so the defect is a delayed/partial refusal rather than silent full acceptance. Unknown components return `UNKNOWN_PRODUCT`.

## Citations

`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`, `src/farmbench/engine/livestock-depth.ts#feedHazard`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/tools/registry.ts#validationSchemaFor`, `src/farmbench/runner/dispatcher.ts#invokeTool`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FH-77-2 — High — feed-time `moldRisk` is caller-trusted; derive it from persisted lot moisture/spoilage/mycotoxin state in `registry-livestock.ts#feedLivestock`.
- FH-77-5 — Medium — the pure `feedHazard` ingredient table is disconnected from catalog feed SKUs; extend it or route the feed handler through the persisted-lot check.
