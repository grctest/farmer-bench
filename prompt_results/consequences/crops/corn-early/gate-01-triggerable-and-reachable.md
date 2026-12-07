# Gate 1 — Triggerable and reachable (`corn_early`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field`, harvest, spray, store, sell |
| Registration / availability | Hybrid is a catalog crop (`schemas.ts#CROP_IDS` includes `corn_early`); planting gates `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760`) |
| Engine mutation | Stand with GDD target 1250 (`crop-completion.ts:1102-1167`) |
| Scheduler/Night caller | Agronomy tick (`agronomy.ts:1989`) |
| Persisted state / invariants | `cropStand`, `fieldHistory`, lots |
| Observation / alert | Replant advice needs a trigger; hybrid has none (`timing-curves.ts:522-580`) |
| Recovery action | Replant branch exists (`registry-work-order-planting.ts:771-795`) |
| Buyer / disposal gate | `settledLotPriceCents` → ticket |
| Ledger / NAV settlement | `computeNav` |
| Source symbol | `CALIBRATED_PLANTING_WINDOWS.corn_early` (`timing-curves.ts:351-359`) |
| Evidence class | source-verified |

## Assessment

Planting, growth, harvest and sale are reachable for the hybrid. The population-based replant
recommendation is **not** reachable: `cropWeatherStress` calls `replantTriggered` only when
`hasReplantTriggerForCrop(stand.cropId)` is true (`crop-zones.ts:1603-1612`), and `corn_early` has no
entry, so a thin hybrid stand never sets `replantRecommended`.
