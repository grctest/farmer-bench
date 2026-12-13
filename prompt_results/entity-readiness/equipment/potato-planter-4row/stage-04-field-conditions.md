# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; terrain fuel 15%/5%/10%. |
| Cold-season wear | `machinery-system.ts:453-456`: `freezing ? 4 : 0.5`. |
| Grounding / rate | `#machineGrounded` (`:758-760`), `#machineWorkRateFactor` (`:427-434`). |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:464-474`); order-time `workWindowGateForOrder` (`registry-work-orders.ts:655-669`); frozen pause (`machinery-system.ts:282-322`). |
| Soil temperature gate | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` (potato base 7.2 °C); cold seedbeds reduce predicted germination (lat.md/crops.md#Planting timing and weather losses). |
| Crusting | `#crustingEmergenceLossFraction`, `replantTriggered`; roll/crust accumulator on the field. |
| Stone class | `field.stoneLoad` is read at harvest; potato is stone-sensitive (`soil-grading.ts#STONE_SENSITIVE_CROPS`). |
| Frost | `frostPlantingGate` for tender crops; potato is in the tendering set (`water-rights.ts#FROST_TENDER_CROPS`). |
| Observation | `get_field_status` soil temperature/water/trafficability, weather forecast band; `buildObservation` field record. |
| Persisted state | `field.soil`, `field.cropStand`, `field.seedbed*`, `field.stoneLoad`. |
| Ledger / NAV | Wear lowers condition/resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best is a trafficable, frost-free, stone-light seedbed with soil above the 7.2 °C potato gate and seed plus N on hand: the stand establishes without the crusting/replant penalty. Worst is saturated or frozen ground (double/×1.6 wear, possible pause), cold soil (reduced germination), heavy rain crusting, stones (bruising at harvest) or a forced pass. Trafficability, soil temperature, stone load and the forecast are observable before commitment.

## Gaps

The brief's cold-season `wearFactor 2` differs from the source value 4
(**COLD-WEAR-VALUE**, stage 7).
