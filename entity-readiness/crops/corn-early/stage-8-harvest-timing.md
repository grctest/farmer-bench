# Stage 8 — Harvest timing: right, too early, too late (`corn_early`)

**Stage verdict:** Partially functional (technical support). Harvest settlement resolves the inherited corn grain-handling profile and consumes moisture/shatter/drydown factors, but the seven-day drydown forecast is absent in `get_field_status` (CE-03), so the agent cannot see it before booking the combine. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Harvest window Sep 5–Oct 15 (earlier than corn Sep 20–Nov 10) | committed-artifact | `catalog/data/crops/corn_early.json:45-58` vs `corn.json:45-58` | Pass (data) |
| No own grain-handling profile; inherits corn's at harvest | source-verified | `engine/crop-completion.ts:821-825`; `catalog/data/grain-handling.json` (no `corn_early` row) | Pass |
| Inherited profile: 20–28% field, 15–20% ideal, 13–15% safe, 22% severe, 1.3–1.4¢ shrink, 4–8¢ drying, 56 lb/bu | committed-artifact | `catalog/data/grain-handling.json:5-26` | Pass (data) |
| `estimateFieldHarvestMoisturePct` / humidity drydown consumed at settlement | source-verified | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#estimateCalibratedHarvestMoisturePct:239`; `crop-completion.ts:831-837` | Pass |
| `moistureCoupledHarvestLossPct` / `shatterLossFactor` consumed at settlement | source-verified | `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct:342`; `engine/timing-curves.ts#shatterLossFactor:497`; `crop-completion.ts:841-866` | Pass |
| `drydownMoisture` / `moistureDiscountCents` published by harvest estimate | source-verified | `engine/harvest.ts#drydownMoisture:91`, `#moistureDiscountCents:136`, `:538-543` | Pass |
| Severe-moisture gate near 22% enforced at sale | source-verified | `elevator.ts#elevatorMoistureDisposition`; `markets-tool-sell-spot.ts:340-355`; `catalog/data/grain-handling.json:15` | Pass |
| `get_field_status` publishes 7-day predicted harvest moisture | source-verified | CE-03: `w3-read-tools.ts#predictedHarvestMoistureFor:118-126` returns null for `corn_early`; `observability.ts:348-357` | Fail |
| Shorter season reduces but does not eliminate late-frost exposure | source-verified | `agronomy.ts:1110-1115` (mature-stage exemption), `:1151-1166` (kill); stage 4 | Pass |

## Full trace

**Public tool / action + exact schema.** `get_field_status` (observe, `*`, paged, `field_ids`/`fieldId`, `include_zones`) publishes soil/stage/gdd/predictedFlowering and conditionally `predictedHarvestMoisture` (`observability.ts:182-362`). `harvest_field` (field_work, `*`, generated closed schema; required `[field_id|fieldId]`; optional `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `machine_id`, `operator`, `trafficOverride`) — `tools/registry.ts:277`, `field-work.ts:375-383`. `sell_spot` (markets, E) may reject wet lots.

**Registration / availability predicate.** Registered once; `harvest_field` `*` phase, `sell_spot` E phase; `get_field_status` read-only. No hidden `corn_early` gate; capacity/cash gating at work-order activation.

**Handler.** `createHarvestWorkOrder` validates header crop scope and combine settings via `checkMachineConfigure`/`headerCoversCrop` (`tools/registry-work-order-harvest.ts`, `engine/machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`). `applyCropWorkOrderCompletion` computes `harvestMoisturePct` with the resolved corn profile (`crop-completion.ts:821-837`), `harvestLossPct`, `calibratedShatterFactor`, `shatterLossPct` (`:841-866`).

**Engine mutation.** Harvest work order completion creates the lot (`harvestToInventory`, `:1152-1238`), removes the stand, debits nutrients at harvest (`:873`), posts residue/compaction. Moisture, test weight and grade are persisted on the lot.

**Scheduler / Night caller.** `runScheduler` → `applyCropWorkOrderCompletion` (`scheduler/index.ts:1674`); night market-system shrinks stored/wet lots (`market-system.ts:293-399`, see stage 11).

**Persisted state + invariants.** Lot `quantity` (integer bushels), `moisturePct`, `testWeight`, `grade`, `valueCentsPerUnit`, `harvestReport` hashed; `harvestToInventory` throws on non-integer/unsafe quantity (`harvest.ts:434-459`); `assertStateInvariants` checks ledger cash and inventory bounds (`invariants.ts:89`).

**Observation / alert.** `get_field_status` shows stage/gdd/predictedFlowering, soil/stone/compaction, and would show `predictedHarvestMoisture` if the profile resolved (CE-03); `get_field_microclimate` shows drydown rate/frost pocket. Elevator handling mentions `elevatorMoistureDisposition` for wet grain.

**Ledger / NAV settlement.** `moistureDiscountCents` and shrink reduce payable cash through `settledLotPriceCents` and elevator scale shrink (`markets-tool-sell-spot.ts:340-432`); drying fee 4–8¢/bu/pt from the inherited profile midpoint (`:350-354`). A wet lot can be rejected at the severe-moisture gate.

**Exact source symbols.** `engine/crop-completion.ts:821-866, 1152-1184`; `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:342`, `#estimateCalibratedHarvestMoisturePct:239`; `engine/harvest.ts#drydownMoisture:91`, `#moistureDiscountCents:136`; `engine/timing-curves.ts#shatterLossFactor:497`; `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor:111`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Settled: Pass. Observable: Fail for the drydown forecast (CE-03). Repeatable: not probed.
