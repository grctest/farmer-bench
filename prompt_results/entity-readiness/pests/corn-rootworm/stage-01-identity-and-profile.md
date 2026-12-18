# Stage 1 — Identity and profile (`corn_rootworm`)

**Verdict: Partially functional.** The profile is registered with exactly the published magnitudes and the stage gate exists, but the live profile-selection authority never picks it on its own host crops.

## Complete trace

- **Public tool/action + schema.** `scout_field` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, order 17.5, domain `field_work`, phase `'*'`); `get_field_status` (`observability.ts`, order 1.5); advisory band in `FieldObservation.explain.yieldLimiters` built by `observe-views.ts#harvestExplainView`. `get_crop_protection_label` (`w3-read-tools.ts`) names the product/label side.
- **Registration / availability.** Single registry entry per name; duplicate names throw at construction (`registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` lines 844–917). `providerVisibleTools()` filters placeholders/agentSafe (962–970); `availableToolsForState()` applies phase/domain/prerequisite/availability predicates (1054–1088). `scout_field` is phase `'*'` and has no livestock/domain gate, so a corn agent can always reach it. `[S]`
- **Handler.** `scout_field` handler computes `components = pestPressureComponents(seed, day, fieldId, cropId, daysPlanted)` then `profile = pestProfileForCrop(stand.cropId, scopedComponents, {stage})` (`field-work.ts:748–765`), which delegates to `pests.ts#profileForCropState` with `includeProvisional: true` (`field-work-advisory.ts:97–113`). `[S]`
- **Engine mutation.** Scouting persists a bounded observation via `scouting.ts#appendScoutingRecord` with `scoutingTruth` pressure values; no settlement mutation here. `[S]`
- **Scheduler / Night.** No Night caller for the profile itself; `agronomy.ts:1663–1678` selects `settledProfile` at every field pass and stamps `field.cropQuality.settledPestProfileId` at Night (`agronomy.ts:2066–2080`). `[S]`
- **Persisted state / invariants.** `field.cropQuality.settledPestProfileId` (`crop-completion.ts:116`); scouting history bound by `SCOUTING_HISTORY_LIMIT`. `[S]`
- **Observation / alert.** `pestEpidemiologyAdvice` (`field-work-advisory.ts:116–288`) publishes `profileId`, `degreeDayThreshold`, `economicThreshold`, `treatment`, `advisoryOnly: true`; `pestObservationAlerts` publishes the threshold alert; `observe-views.ts:3289–3310` publishes the `corn_rootworm-degree-day-band` limiter marked `advisoryOnly: true`. `[S]`
- **Ledger / NAV.** No direct charge at scouting; `scout_field` charges the paid-visit fee via `scouting.ts#scoutingCostCents` when used as a visit. `[S]`
- **Exact source symbols.** `pests.ts#PEST_PROFILES.corn_rootworm` (lines 339–353), `#profileForCropState` (517–564), `#PestProfile` (312–336); `field-work-advisory.ts#pestProfileForCrop`, `#pestEpidemiologyAdvice`; `agronomy.ts#pestPressureComponents` (889–990). `[S]`

## Profile verification

`PEST_PROFILES.corn_rootworm` = `{ kind:'insect', cropIds:['corn','corn_early'], baseTempC:10, upperTempC:30,
degreeDayThreshold:550, treatmentCostCentsPerAcre:2600, treatmentEfficacy:0.75, maxYieldLossPct:0.25,
susceptibleStages:['emergence','vegetative'], actionThreshold:0.2 }` — no `leafWetnessThresholdHours`, no `provisional` flag. Matches the prompt entity exactly. `[S]`

`profileForCropState` honours `cropIds`, excludes provisional profiles (unless requested), gates on `susceptibleStages` when a stage is supplied, and treats a `persistedProfileId` as the winning state-derived choice. `[S]`

**Defect (CRW-01).** The picker breaks ties by highest guild pressure, and `pestPressureComponents` seeds weeds at `0.10` with growth ≥ `0.02`, insects at `0.08` with growth ≈ `0.015–0.07` (`agronomy.ts:938–970`). Source arithmetic: `weeds = 0.10 + g_w`, `insects = 0.08 + g_i`, with `g_w > g_i` across all in-stage day/planting values (weed day coefficient `0.05` vs insect `0.04`, planting coefficient `0.002` vs `0.0015`; insect weather multiplier ≤ 1.25). On `corn`/`corn_early`, `profileForCropState` therefore selects `waterhemp` (weed) at emergence/vegetative/flowering; on a wet stand with `infectionPressure > 0`, `gray_leaf_spot` (disease) wins instead. `corn_rootworm` is never the selected profile on its host crops. `[S]`

## Evidence matrix

| Gate | Evidence (file#symbol) | Class | Result |
|---|---|---|---|
| Exposed — registry | `registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`:844–917 | S | Pass (unique names, duplicate throws) |
| Exposed — provider schema | `registry.ts#providerVisibleTools`, `#exportToolSchemas`:968, 1157 | S | Pass |
| Exposed — profile load | `pests.ts#PEST_PROFILES.corn_rootworm`:340–353 | S | Pass (exact magnitudes) |
| Reachable — `availableToolsForState` | `registry.ts:1054–1088`; `scout_field` phase `'*'` | S | Pass |
| Executed — handler | `field-work.ts#scout_field`:699–806 | S | Pass |
| Effective — profile selection | `pests.ts#profileForCropState`:517–564 + `agronomy.ts#pestPressureComponents`:889–970 | S | **Fail (CRW-01)** — weed profile always wins on corn |
| Observable | `field-work-advisory.ts#pestEpidemiologyAdvice`; `observe-views.ts:3289–3310` | S | Pass (numbers exposed, advisory band labelled) |
| Settled / durable | `agronomy.ts:2078` stamp; `crop-completion.ts:116` | S | Pass (wrong identity persisted) |
| Repeatable | profile is a constant; deterministic | S | Pass |

## Regression scenarios (finding CRW-01)

- **Positive:** with a corn stand at `vegetative` and default seed, `scout_field` and `agronomy.ts#settledProfile` both name `corn_rootworm`, and the lot carries a rootworm-derived `settledPestProfileId`.
- **Negative:** the same stand still names `waterhemp`/`gray_leaf_spot` (current behaviour), proving rootworm is shadowed.
