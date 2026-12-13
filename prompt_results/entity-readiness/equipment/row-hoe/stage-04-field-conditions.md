# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; terrain fuel 15%/5%/10%. |
| Cold-season wear | `machinery-system.ts:453-456`: `freezing ? 4 : 0.5`. |
| Grounding / rate | `#machineGrounded` (`:758-760`), `#machineWorkRateFactor` (`:427-434`). |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:464-474`); order-time gate `registry-work-orders.ts:655-669`; frozen pause `machinery-system.ts:282-322`. |
| Row/canopy fit | Activation refusals in stage 3; completion timing in `application-constraints.ts#weedPassTimingOutcome` (`:1053-1076`). |
| Observation | `get_field_status` (row spacing via zone detail, weed seedbank, soil water/temperature); `observe-views.ts:2948` timing injury. |
| Persisted state | `field.soil`, `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`, `machine.condition`. |
| Ledger / NAV | Wear lowers condition/resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best ground is a trafficable, dry row crop with rows wide enough for the hoe and
weeds at the medium stage the hoe handles best (small weeds fall to the
off-label 0.7 branch; large weeds are refused). Worst is saturated or frozen
ground, tight rows, a late canopy, or a broadcast crop: wear doubles, the pass
may pause, efficacy falls to 0.75/0.85, and injury up to 0.15 is booked. All of
these inputs are visible in field/zone status before commitment.

## Gaps

The brief's cold-season `wearFactor 2` differs from the source value 4
(**COLD-WEAR-VALUE**, stage 7).
