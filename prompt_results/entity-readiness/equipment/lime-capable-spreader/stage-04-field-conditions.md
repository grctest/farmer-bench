# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`machinery.ts:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; `#terrainFuelUplift` adds 15%/5%/10%. |
| Cold-season wear | `src/farmbench/engine/machinery-system.ts:453-456`: `freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5`. |
| Grounding and rate | `#machineGrounded` (`machinery.ts:758-760`), `#machineWorkRateFactor` (`machinery.ts:427-434`). |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`soil.ts:464-474`): frozen below 2 °C, saturated at the water/pore thresholds; order-time gate `workWindowGateForOrder` (`registry-work-orders.ts:655-669`) unless `trafficOverride`. |
| Frozen pause | `machinery-system.ts:282-322` pauses an active order on frozen ground unless the order recorded an override (`FROZEN_GROUND`). |
| pH ceiling | `LIME_PH_CEILING` 7 refuses at or above pH 7 (`registry-work-order-lime.ts:168-175`). |
| Sufficiency/staleness | Advisory warnings only at booking (`registry-work-order-lime.ts:206-260`); `limeStaleStatus` (`soil-grading.ts:443`) feeds the observation and the yield drag (`soilGradingQualityFactor`, `limeStalenessYieldFactor`). |
| Observation | `src/farmbench/engine/observe-views.ts:2592` and `observe-alerts.ts:3225` publish lime staleness; `get_field_status` shows pH, soil water and trafficability. |
| Persisted state | `field.soil`, `field.lime`, `field.compaction`, `machine.condition`, `machine.mudWorkHours`. |
| Ledger / NAV | Wear lowers condition and resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best practice is a trafficable, acidic field with room below the pH ceiling
and a fresh (non-stale) lime stamp: the correction is credited through
`applyLime` and the staleness drag is cleared by the new application date. Worst
is a saturated or frozen field (double/×1.6 wear, possibly a pause), a field at
or above pH 7 (hard refusal), or stale/within-sufficiency lime where the pass is
still allowed but mostly wasted (advisory warnings disclose it). `buildObservation`
exposes pH, trafficability and lime staleness before the agent books.

## Gaps

- The brief's cold-season `wearFactor 2` differs from the source value 4
  (**COLD-WEAR-VALUE**, stage 7).
- Applying between pH 6 and 7 is allowed with a warning; since `applyLime`
  converges on 6.8, a pass at 6.9 slightly lowers pH. Low, documented in
  findings.
