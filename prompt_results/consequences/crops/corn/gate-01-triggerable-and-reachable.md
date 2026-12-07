# Gate 1 — Triggerable and reachable (`corn`)

Gate verdict: **Pass (core paths) / Partial (out-of-window neglect)**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field`, `create_harvest_work_order`, `spray_field`, `store_grain`, `sell_grain`; schemas exported from `tools/registry.ts#TOOL_REGISTRY`/`exportToolSchemas` |
| Registration / availability | `plant_field` reachable when field has no stand (`registry-work-order-planting.ts:757-796`); harvest requires mature stand + trafficable (`registry-work-order-harvest.ts:266-304`) |
| Handler | `createPlantWorkOrder` → `applyPlantCompletion` (`crop-completion.ts:760`); `createHarvestWorkOrder` → `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Creates `cropStand` (`crop-completion.ts:1102-1239`); harvest clears stand and mints lot (`crop-completion-harvest.ts:150-241`, `:1551-1557`) |
| Scheduler/Night caller | Agronomy tick advances stand (`agronomy.ts:1989-2049`); storage Night pass (`market-system.ts:415`) |
| Persisted state / invariants | `cropStand` (GDD, stage, quality history), `fieldHistory`, inventory lots; `assertStateInvariants` |
| Observation / alert | `buildObservation` plus frost/crust/wet-bin alerts; not exhaustively traced |
| Recovery action | Replant after failed stand (`registry-work-order-planting.ts:771-795`) |
| Buyer / disposal gate | `settledLotPriceCents` → `buildSettlementTicket` |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav` (`scoring.ts:777`) |
| Source symbol | `corn.json`; `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn` (`:337-345`) |
| Evidence class | source-verified |

## Assessment

Every corn omission the prompt names is reachable through a public action: outside-window planting
is committable (warning only, `work-order-planning.ts:265-287`; frost needs an override,
`registry-work-order-planting.ts:1449-1466`), and never-harvesting is simply the absence of a harvest
order while the stand persists (`crop-completion.ts:1773-1852`). Helpers such as `floweringHeatFactor`
and `lodgingLossFactor` are not counted as loops; the live heat path is
`agronomy.ts:1789-1809`.
