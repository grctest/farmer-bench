# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`machinery.ts:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; `#terrainFuelUplift` 15%/5%/10%. |
| Cold-season wear | `src/farmbench/engine/machinery-system.ts:453-456`: `freezing ? 4 : 0.5`. |
| Grounding / rate | `#machineGrounded` (`machinery.ts:758-760`), `#machineWorkRateFactor` (`:427-434`): 1 at ≥70, 0.8-0.9 in 40-69, 0 below 40. |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:464-474`); order-time `workWindowGateForOrder` (`registry-work-orders.ts:655-669`) unless `trafficOverride`; frozen pause (`machinery-system.ts:282-322`). |
| Weed pressure readout | `get_field_status` publishes the weed seedbank, projected seedbank and resistance alerts (`lat.md/crops.md#Soil`); `src/farmbench/engine/observe-views.ts:2948` publishes pass timing injury. |
| Wet-pass consequence | A weeder pass on wet soil still cuts seedbank but the field takes the shared compaction/wear path; a failed tool decision instead raises the seedbank (`crop-operations.ts:1802-1820`). |
| Persisted state | `field.soil`, `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`, `machine.condition`. |
| Ledger / NAV | Wear lowers condition/resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best ground is trafficable, dry enough for the tines to kill rather than transplant, with weeds at the stage the weeder handles (small = full efficacy, medium = 0.55). Worst is saturated or frozen ground (double/×1.6 wear, possible pause), a late canopy or low-skill operator (efficacy 0.75/0.85 and stand injury), tight rows (extra 0.04 injury), and a large-weed or clean field where the pass is refused or spreads seed. Trafficability, weed pressure and timing are all observable before commitment.

## Gaps

The brief's cold-season `wearFactor 2` differs from the source value 4
(**COLD-WEAR-VALUE**, stage 7).
