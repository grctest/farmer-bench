# Stage 6 - Cash-crop interplay

Trace companion competition into agronomy quality and termination N/residue into the soil and the next crop.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `intercropFactor` is imported by the live agronomy system. |
| Reachable | Pass | Applies whenever a field has an active companion and a crop stand. |
| Executed | Pass | Called in the per-tick physical-quality product. |
| Effective | Partial | Competition is priced for 61 days, not the documented first 60. N/residue reach soil, but the standard cover-credit path is separate. |
| Observable/recoverable | Partial | `qualityFactor` is exposed in intercrop status; the yield consequence is indirect. |
| Settled/durable | Pass | Soil N and residue persist; competition is recomputed from the persisted planting clock. |
| Repeatable/economical | Partial | Depends on the grazing mint and repeat N credits. |

## Trace

- **Tool/schema:** no separate tool; `intercropFactor` is read by `get_intercrop_status` and applied by `createAgronomySystem`.
- **Registration/availability:** `createAgronomySystem` is assembled in `src/farmbench/engine/systems.ts:187`.
- **Handler/engine mutation:** `intercropFactor` returns 1 with no active companion, else the profile competition factor while age <= 60 and 1 afterwards (`src/farmbench/engine/intercropping.ts:498-512`). It multiplies the physical-quality product in agronomy (`src/farmbench/engine/agronomy.ts:1764`).
- **Scheduler/Night caller:** the agronomy system runs every tick; no extra scheduler caller.
- **Persisted state/invariants:** reads `field.intercrop.plantedYearIndex/plantedDay`; writes daily quality through the stand.
- **Observation/alert:** `get_intercrop_status` publishes `qualityFactor` (`src/farmbench/tools/registry/intercropping.ts:185`).
- **Ledger/NAV:** no direct ledger move; quality feeds standing-crop value and harvest.
- **Nutrient path:** `applyCropNutrientUptake` is called only for an actual `field.cropStand` in agronomy (`src/farmbench/engine/agronomy.ts:1375-1386`). Companion termination applies N directly to soil in `terminateIntercrop`; it does not run crop uptake. `cerealRyeImmobilizationPenaltyLbAc` is only a nitrogen-recommendation term (`src/farmbench/engine/nutrient-recommendations.ts:653-659`), not a companion-termination settlement.
- **Source symbol:** `src/farmbench/engine/intercropping.ts#intercropFactor`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.
- **Evidence class:** source-verified.

## Stage result

Competition is live and bounded. The age test is inclusive at day 60 (`age <= 60`), so the penalty lasts through day 60 rather than the first 60 days (IC-60-7). Companion N and standard cover N are separate authorities, as the prompt warned.
