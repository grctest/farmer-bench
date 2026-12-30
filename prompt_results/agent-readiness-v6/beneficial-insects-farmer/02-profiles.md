# 02 Profiles

## Scope

Can the agent discover each beneficial's target pests, efficacy, cost, persistence, species/crop fit, and trade-offs before spending?

## Stage verdict

**Fully functional (source-verified)** — the full profile table is published from one authority and per-field crop fit is projected as eligibility. Runtime observation was not re-probed.

## Published profiles (current source)

| Beneficial id | Name | Target pest ids | Efficacy | Cost ¢/acre | Persistence (days) | Crop fit via `PEST_PROFILES.cropIds` | 40-acre cost |
|---|---|---|---:|---:|---:|---|---:|
| `lady_beetle` | Lady beetles | `soybean_aphid` | 0.35 | 1,800 | 30 | soybean | 72,000¢ |
| `lacewing` | Green lacewings | `soybean_aphid`, `corn_rootworm` | 0.30 | 2,200 | 35 | soybean, corn, corn_early | 88,000¢ |
| `parasitic_wasp` | Parasitic wasps | `corn_rootworm` | 0.40 | 2,600 | 25 | corn, corn_early | 104,000¢ |
| `predatory_mite` | Predatory mites | `two_spotted_spider_mite` | 0.25 | 2,000 | 28 | soybean | 80,000¢ |

- Suppression multiplier = `max(MIN_SUPPRESSION, 1 - strongest target efficacy)`; `MIN_SUPPRESSION` is 0.4 and the strongest published efficacy is 0.4, so the floor never binds today (0.6–0.75).
- Crop fit is not a profile column: `beneficialTargetsCrop` intersects `BENEFICIAL_PROFILES[].targetPestIds` with `cropRelevantPestIds(cropId)` derived from `PEST_PROFILES[].cropIds`.
- Every profile is flagged provisional (`beneficial...-release-band` rows in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`), and the observation marks `provisional: true`.
- `beneficialTargetKind` always returns `pest`; no disease-targeted beneficials are published.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_observation` `catalogues.beneficials` + `beneficialEligibility`; `get_observation` `pestPressure` exposes profile id/name/kind. |
| Reachable | Pass | Read-only observation; no prerequisites. |
| Executed | Pass (read path) | Values read directly from `BENEFICIAL_PROFILES`. |
| Effective | Pass | `beneficialTargetsCrop` / `pestProfileIdsForPressure` derive crop fit from the same profiles settlement uses. |
| Observable and recoverable | Pass | `beneficialFieldEligibility` reports a named refusal reason per beneficial. |
| Settled and durable | N/A | Read stage. |
| Repeatable and economical | Partial | Cost/persistence/efficacy are published; the pre-spend economics (expected yield delta) are not published and must be derived by the agent. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Efficacy/cost/persistence | `get_observation` | observe read-only | `buildObservation` | none | none | none | `catalogues.beneficials[].{efficacy,costCentsPerAcre,persistenceDays,provisional}` | none | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Target pest ids | `get_observation`; `activeBeneficialReleaseView` | observe; field read | `buildObservation`; `fieldDecisionProjection` | none | none | none | `catalogues.beneficials[].targetPestIds`, `beneficialReleases[].targetPestIds` | none | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` | source-verified |
| Crop/species fit | `get_observation` | observe | `fieldDecisionProjection` | none | none | none | `beneficialEligibility[]` per field: `{ beneficialId, eligible, reason?, cropId? }` | none | `src/farmbench/engine/beneficials.ts#beneficialFieldEligibility`, `src/farmbench/engine/beneficials.ts#beneficialTargetsCrop` | source-verified |
| Pest category join | `get_observation` | observe | `fieldDecisionProjection` | none | none | `stand.cropId` | `pestPressure.profileId` / `profileName` / `kind` | none | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | source-verified |
| Provisional provenance | `get_observation` | observe | `buildObservation` | none | none | catalog registers | `catalogues.beneficials[].provenanceId` | none | `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` | source-verified |

## Trace

1. `BENEFICIAL_PROFILES` (`src/farmbench/engine/beneficials.ts`) is the single authority for `targetPestIds`, `efficacy`, `costCentsPerAcre` and `persistenceDays`.
2. `buildObservation` serialises every profile verbatim into `catalogues.beneficials`; no value is recomputed or hidden.
3. Before spending, the agent can call `get_observation` and read `beneficialEligibility`: `beneficialFieldEligibility` checks `isBeneficialId`, active crop, `beneficialTargetsCrop`, active cap and same-day duplicate, returning a named reason.
4. `pestPressure.profileId` on the same field read names the current dominant guild, so the agent can compare the target list to the current pressure.
5. Trade-off inputs the agent gets: per-acre cost, persistence days, efficacy, and the crop-level suppression factor; the actual yield/NAV effect must be computed by the agent from the exposed crop sensitivities and prices.

## Findings linked

- BI-02 (Medium): the published target set only spans two crop pest guilds (insect guilds on corn and soybean); typical protected crops have no entry at all in `beneficialEligibility` that would be true.
- BI-07 (Low): the "no release = exactly 1" identity claim is not floating-point exact.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: profiles discoverable; runtime not re-probed.

