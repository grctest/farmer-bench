# Gate 1 — Triggerable and reachable (`winter_wheat`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field`, harvest, spray, store, sell |
| Registration / availability | Stand/occupied gates `registry-work-order-planting.ts:757-796`; harvest horizon 730 advertised (`:1633-1667`) |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760`); `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Stand with GDD 1650 and `vernalizationIncluded: true` (`crop-completion.ts:1115-1117`) |
| Scheduler/Night caller | Agronomy tick; chill delta (`agronomy.ts:1996-2003`) |
| Persisted state / invariants | `cropStand.vernalizationHours`, stage, history |
| Observation / alert | Vernalization/winterkill alerts (partial) |
| Recovery action | Replant (`registry-work-order-planting.ts:771-795`) |
| Buyer / disposal gate | `settledLotPriceCents` → ticket |
| Ledger / NAV settlement | `computeNav` |
| Source symbol | `CALIBRATED_PLANTING_WINDOWS.winter_wheat` (`timing-curves.ts:381-389`); `HARVEST_HORIZON_REQUIREMENTS` (`run-config.ts:103-105`) |
| Evidence class | source-verified |

## Assessment

Planting in Aug–Oct and harvesting the next summer are reachable in a 730-day run. The un-met
vernalization case is reachable (warm autumn), and the harvest tool explicitly reports the
multi-year requirement. The **unharvested** case is reachable but, as Gate 5 shows, once the single
year-1 window passes the stand can never be harvested. [Enhanced: the year-1 window applies to the
whole-field harvest path only; zoned fields (the default) take `createZonedHarvestWorkOrder`
(`registry-work-order-harvest.ts:260-265`) and are not window-checked at all.]
