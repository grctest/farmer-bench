# Stage 7 — Growth and monitoring

Checks GDD stage advance for the 1100-unit spring crop and whether the agent can see a lagging stand, a heat window or an unmet pollination opportunity.

## Persona question

Does the stand actually move planted → emergence → vegetative → flowering → pod fill → mature at base 5, and does `get_field_status` publish every decision-critical signal plus the next enabling tool?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `photoperiodFactor` live | source-verified | `phenology.ts#createCropStand:202`, `#gddForDay:254`, `#stageForGdd:280`, `#advanceStandDayWithClimate:739`, `#effectiveGddForDay:709`, `#photoperiodFactor:665`; `crop-completion.ts:640-669` | Pass |
| 1100 GDD target at base 5 flows from catalog | source-verified | `canola.json:4-9`; `crop-completion.ts:642-644` | Pass |
| Vernalization irrelevant for spring type | source-verified | `canola.json:9` (`vernalization_included:false`); `crop-completion.ts:647-649` only sets the flag when true; `effectiveGddForDay:717-723` passes through without a vernalization input | Pass |
| `dailyQualityProduct` stage/quality-gated | source-verified | `phenology.ts#dailyQualityProduct:414`, weights `CROP_STRESS_WEIGHTS.canola:476` (sum 1) | Pass |
| `get_field_status` publishes population, stage, predicted flowering, pollination status, water/N stress, next enabling tool | source-verified | `observability.ts:296-324` (stage `:312-314`, `predictedFloweringDay :303`, `waterStressKyStage :304`, `emergedPlantsPerAcre :296`); **no pollination field or enabling-tool field in the row**, `observe.ts` opportunities exist separately | Partial (CAN-08, CAN-09) |
| Pollination opportunity discoverable elsewhere | source-verified | `tools/livestock/registry-apiary-contracts.ts#pollinationOffers:43`; `engine/observe-alerts.ts:891` projects flowering day in alerts | Pass |
| Stand telemetry is bounded by invariants | source-verified | `state/invariants.ts:663-686` pollination factor bounds | Pass |

## Full trace

- **Public tool/action + schema:** `get_field_status` (phase `*`, paginated), `get_observation`, `get_crop_guide`, `manage_bees action=offers`, `get_replant_advice`.
- **Registration/availability:** `observability.ts:182` and `:774`; `TOOL_REGISTRY` duplicate guard; no canola-specific gating.
- **Handler:** `getFieldStatus` maps live `field.cropStand` into a row; `buildObservation` (`observe.ts:1669`, views in `observe-views.ts`) produces alerts/deadlines/opportunities with enabling tools.
- **Engine mutation:** agronomy per tick computes `cropGdd` via `quarterlyCropGdd` (`agronomy.ts:711-721`), applies `applyCropNutrientUptake`, daily stress channels, and writes `stand.gddAccrued`, `stage`, `qualityHistory`, `cumulativeQuality`, `biologicalYieldPerAcre` (`agronomy.ts:1280-1333`).
- **Scheduler/Night caller:** `createAgronomySystem` (`systems.ts:178`) runs each tick; `runTick` (`tick.ts:80`).
- **Persisted state + invariants:** `CropStand` fields in `field.cropStand`; `state/invariants.ts:663-686` validates pollination factor accumulators and quality history.
- **Observation/alert:** field status as above; `observe-alerts.ts:855-863` raises low-population alerts only when `targetPlantsPerAcre` exists (canola never has one), `observe-alerts.ts:891-893` names projected flowering day.
- **Ledger/NAV settlement:** growing-crop value via `crop-valuation.ts#growingCropValueCents` and scoring (no direct cash until sale).
- **Exact symbols:** `phenology.ts:202,254,280,321,414,476,665,709,739`; `agronomy.ts:711,722,752,1280,1301,1314,1330`; `observability.ts:182,296,303,312`; `observe-alerts.ts:855,891`; `state/invariants.ts:663`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Monitoring tools registered with complete schemas. |
| Reachable | Pass | Reads always available. |
| Executed | Pass | Stand advances with persisted GDD/quality. |
| Effective | Pass | Quality drives biological yield and later settlement. |
| Observable/recoverable | **Fail** | No pollination status or population target on `get_field_status`; forecast flowering miscalibrated; low-stand alert never fires for canola (CAN-04, CAN-08, CAN-09). |
| Settled/durable | Pass | Stand persists across ticks and the year boundary. |
| Repeatable/economical | Pass | Deterministic annual re-plant/re-advance. |

## Stage verdict

- Technical support: **Partial** — growth engine solid, observation layer incomplete for canola.
- Economic viability: **Not verifiable** — source-only.
