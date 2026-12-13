# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; terrain fuel 15%/5%/10%. |
| Cold-season wear | `machinery-system.ts:453-456`: `freezing ? 4 : 0.5`. |
| Grounding / rate | `#machineGrounded` (`:758-760`), `#machineWorkRateFactor` (`:427-434`). |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:464-474`); order-time gate (`registry-work-orders.ts:655-669`); frozen pause (`machinery-system.ts:282-322`). |
| Frost and clamp | `rootFrostExposureLossPct` charges 0.5%/sub-zero degree capped at 5% on unprotected root lots; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` scales rot by protected/warm/wet/frozen clamp (`crop-quality.ts:266-300`, `:1440-1450`). |
| Tare and sugar | `sugarBeetQuality` moves with soil water, nitrogen and delay (`crop-quality.ts:320-352`). |
| Observation | `get_field_status` soil temperature/water/trafficability, stand stage; weather forecast band; storage status frost protection. |
| Persisted state | `field.soil`, `field.cropStand`, lot storage-quality (`clampCondition`, storability). |
| Ledger / NAV | Wear lowers condition/resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best is a trafficable, stone-light, frost-free beet field lifted into a dry prepared clamp: sugar is preserved and tare stays low. Worst is saturated or frozen ground (double/×1.6 wear, possible pause), a delayed lift into freezing nights (tare rises with delay, frost charges an unprotected clamp), a wet clamp (rot multiplier), or a forced pass. Trafficability, soil temperature, frost forecast and tare risk are observable before commitment.

## Gaps

The brief's cold-season `wearFactor 2` differs from the source value 4
(**COLD-WEAR-VALUE**, stage 7).
