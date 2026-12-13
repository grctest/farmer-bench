# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; terrain fuel 15%/5%/10%. |
| Cold-season wear | `machinery-system.ts:453-456`: `freezing ? 4 : 0.5`. |
| Grounding / rate | `#machineGrounded` (`:758-760`), `#machineWorkRateFactor` (`:427-434`). |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:464-474`); order-time gate (`registry-work-orders.ts:655-669`); frozen pause (`machinery-system.ts:282-322`). |
| Frost | `src/farmbench/engine/weather.ts#frostHarvestGate` for frost-sensitive harvests; a lift in frost also hits `rootFrostExposureLossPct` on stored roots (`crop-quality.ts`). |
| Stone | `field.stoneLoad` drives dockage, damage rolls and bruise (`crop-completion-harvest.ts:269-315`, `:690-710`). |
| Soil temperature | `potatoCureOutcome` curing days and heat penalty from `field.soil.temperatureC` (`crop-quality.ts:136-166`). |
| Observation | `get_field_status` soil temperature/water/trafficability, stone load, stand stage; harvest explain block (`observe-views.ts#harvestExplainView`). |
| Persisted state | `field.soil`, `field.stoneLoad`, `field.cropStand`, lot bruise/quality. |
| Ledger / NAV | Wear lowers condition/resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best is a trafficable, stone-light, frost-free field with warm dry soil: the lift preserves yield and grade. Worst is saturated or frozen ground (double/×1.6 wear, possible pause), a stony field (dockage up to 12% × 1.5 for potato, bruise grade ceiling, harvester strike), a compacted field, or a cold late lift (longer curing, heat/delay penalties, higher storage loss). Trafficability, stone class, soil temperature and frost risk are all observable before committing to the slow 2 ac/h pass.

## Gaps

The brief's cold-season `wearFactor 2` differs from the source value 4
(**COLD-WEAR-VALUE**, stage 7).
