# Stage 2 — Acquisition (cow)

**Stage verdict:** Partially functional.

**Scope:** `buy_livestock` for `dairy_cow`/`beef_cow_calf`/`feedlot`, `order_input`, `manage_forage`, `manage_pasture`, housing capacity, purchase age defaults, starter reserves, delivery, work-order activation and cash.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified | Single purchase handler. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Species/age aliases normalized. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash gate. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1034` | source-verified | No `lactationDay` assignment anywhere in the purchase handler. |
| Engine mutation | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/engine/housing.ts#checkHousingCapacity` | source-verified | Forage/haul and housing caps. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceForageNight`) | source-verified | Forage work orders settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Herd bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (`pendingInputs`) | source-verified | Undelivered inputs visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Purchase posts cash/livestock. |

## Positive path

A correct agent buys cattle, receives a default mature breeding age and short feed/water reserve, orders forage/feed and activates delivery work orders; `applyForageWorkOrderCompletion` credits persisted forage.

## Negative / guard path

No dairy purchase class seeds a positive `lactationDay`: the only lactation defaults in current source are `0` (`registry-livestock-husbandry.ts:768,1436`) or `305` for dry-off (`:169`). An open cow must calve before milk accrues, so a day-1 dairy purchase has no saleable milk for most of the season.

## Findings

- COW-02 (High): no lactating-dairy acquisition class — [findings-and-fixes.md](findings-and-fixes.md).
