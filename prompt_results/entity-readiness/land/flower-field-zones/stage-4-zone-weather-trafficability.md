# Stage 4 — Zone weather, soil and trafficability

Verdict: **Not functional** for flowers. Per-zone microclimate, soil yield factors and trafficability are live generically, but no flower bloom/rain/frost stage consumes them, so a wet zone cannot block a flower cut while another proceeds.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower bloom-stage weather argument |
| Reachable | Fail | No flower stand |
| Executed | Fail | No per-zone flower weather gate |
| Effective | Fail | No cut refusal from zone weather |
| Observable and recoverable | Fail | No per-zone weather in flower observation |
| Settled and durable | Fail | No weather-driven flower state |
| Repeatable and economical | Fail | No second cut under different zone weather |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Microclimate is live | `src/farmbench/engine/crop-zones.ts#microclimateForField:1189` | Per-field frost/hail/drydown profile | source-verified |
| Flowering heat group is live | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1201` | Heat groups for known crops | source-verified |
| Zone yield factor is live | `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor:170` | Zone-level yield scaling | source-verified |
| Soil trafficability is live | `src/farmbench/engine/soil.ts#isTrafficable` | Frozen/wet gates for field work | source-verified |
| Field weather is live | `src/farmbench/engine/weather.ts#fieldWeather`, `#hailDamageForField` | Seeded per-field weather | source-verified |
| Design intent requires per-zone weather | `lat.md/weather.md:23`, `lat.md/spatial-realism.md:11` | Microclimate documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower weather action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower weather gate.
4. **Engine mutation.** `microclimateForField:1189` runs for known crops.
5. **Scheduler / Night caller.** `advanceAllZones:604` uses local weather generically.
6. **Persisted state + invariants.** No flower weather stamp.
7. **Observation / alert.** `buildObservation:2280` has no per-zone flower weather detail.
8. **Ledger / NAV settlement.** No rain/hail grade loss for flowers.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FZONE-06 (High). Fix: add a flower bloom-stage weather gate that reads `microclimateForField:1189` and `isTrafficable` per zone, refuses a cut on a wet/frozen/hail-damaged zone while allowing sound zones, and publishes the per-zone detail in `buildObservation:2280`. See `findings-and-fixes.md`.
