# Stage 5 — Drift exposure

**Prompt requirement:** do `driftDepositionFactor` and `createApiarySystem` spray drift actually poison colonies at a bad site?

## What works

- `driftDepositionFactor` implements real geometry: target bearing vs wind direction (no deposition if alignment >60°), distance vs setback buffer, wind push and distance decay (`src/farmbench/engine/weather.ts:1219-1249`). `driftSetbackDistanceM` widens the buffer with wind (`:1251-1263`), and `fieldLocationFromId` gives deterministic centroids (`:1131-1144`).
- The tick consults it when a spray work order is active: it computes `bufferM`, `deposition`, multiplies the catalog `spray_drift_exposure_probability` (0.1) by `deposition × siting.driftExposureFactor`, and rolls the exposure on the `apiary` stream (`src/farmbench/engine/bees.ts:849-895`). A hit applies `spray_drift_health_loss_points` (5) to colony health and `beekeeperFallout` standing/fee dock (`:896-907,981-986`).
- The roll is gated by `placement === 'spray_adjacent' || siting.code === 'SITING_SPRAYER_ROUTE'`, an active spray order, a seam field, no pollinator notice coordination, and a once-per-day ordinal — so a coordinated spray avoids the hit (`bees.ts:877-895`, `pollinatorNoticeActive` at `:847-848`).
- Observation publishes `driftExposureFactor` per colony (`observe-views.ts:1470-1472`), and `apiary:siting` alerts reflect the hazard.

## What is broken / missing for an AI agent

- **Drift is rarely reachable.** Deposition returns 0 when the field centroid is within the buffer, when wind blows away (>60° misalignment), or at zero distance; with the base buffer 30 m and typical field-id centroid separation, the multiplied probability is often well below the nominal 0.1. There is no agent-facing estimate of deposition for a candidate site.
- `driftDepositionFactor` is engine-only (no registered tool; the string appears only as a schema arg key in `input-schema-fallbacks.ts:70,561`), so the agent cannot evaluate "is this site downwind of the sprayer?" before placement.
- A spray work order must be actively running on the same tick and the colony must be branded to a field; an apiary-only agent that never creates a spray order sees no drift, even at a `spray_adjacent` site. The lethal-siting consequence therefore depends on unrelated crop work the persona does not perform.
- `driftExposureFactor` is persisted for observation but the last computed deposition is not, so the agent cannot tell whether a near-miss was due to geometry or a lucky RNG roll.

## How to fix

1. Register a `get_drift_risk` tool (or `manage_bees action:assess_drift`) wrapping `driftDepositionFactor` + `driftSetbackDistanceM` + `nearestSensitiveNeighbour` with the current wind, returning expected deposition and drift probability for a candidate `fieldId`.
2. Persist `lastDriftDeposition`/`lastDriftRollDay` on `ApiaryState` and publish in observation so the agent sees why a hit did or did not occur.
3. Consider a scheduled/sessional spray exposure for `spray_adjacent` sites so drift is consequential even without a same-tick spray order.
