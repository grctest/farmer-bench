# 01 Orientation

## Scope

Can the agent discover target pest guilds, field pressure, active releases, remaining persistence, and the next enabling tool from public reads rather than hidden constants?

## Stage verdict

**Fully functional (source-verified)** — public reads publish the static beneficial catalogue, per-field pest pressure/profile identity, active releases with days remaining and suppression, per-field cap accounting, per-beneficial eligibility with refusal reasons, and expiry alerts. Runtime observation was not re-probed.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `buildObservation` publishes `catalogues.beneficials`, `beneficialReleases`, `beneficialCap`, `beneficialEligibility`, `strongestBeneficialRelease`; `scout_field` publishes `beneficialReleases`. |
| Reachable | Pass | `get_observation` and `scout_field` are public M/A/E reads; availability is unconditional at the opening state (verified read-only via `availableToolsForState`). |
| Executed | Pass (read path) | Observation projection calls the same `isActiveBeneficialRelease` predicate as settlement, so expired releases vanish. |
| Effective | Pass | `pestPressure` block names the current profile id/name/kind/pressure/thresholds; agent can correlate with `targetPestIds` and `beneficialEligibility`. |
| Observable and recoverable | Pass with friction | `beneficialExpiryAlerts` fires at ≤3 days; `get_field_status` does not project releases (must use observation/scout). |
| Settled and durable | N/A (read stage) | No mutation. |
| Repeatable and economical | N/A (read stage) | — |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Static beneficial catalogue | `get_observation` (observe domain, read-only) | `observeToolEntries`; available every phase via base tool | `buildObservation` → `catalogues.beneficials` | none (derived from `BENEFICIAL_PROFILES`) | none (read path) | none | `catalogues.beneficials[]` with `targetPestIds`, `efficacy`, `costCentsPerAcre`, `persistenceDays`, `provenanceId`, `provisional`; `maxActivePerField`; `enablingTool: release_beneficials` | none | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` | source-verified |
| Per-field active releases | `get_observation`; `scout_field` | `observeToolEntries`, `fieldWorkToolEntries` (`scout_field` M/A/E) | `fieldDecisionProjection`; `scout_field` handler | none | none | `field.beneficials[]` (optional, guarded by `assertCropAnimalCareState`) | `beneficialReleases[]`: `id`, `beneficialId`, `targetPestIds`, `targetKind`, `daysRemaining`, `untilDay`, `windowTruncated`, `suppression`, `provenanceId`, `provisional`, `consumedLotId`, `enablingTool` | none | `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Cap / remaining | `get_observation` | observe | `fieldDecisionProjection` | none | none | active count only | `beneficialCap: { active, max: 6, remaining }` | none | `src/farmbench/engine/beneficials.ts#beneficialCapSummary` | source-verified |
| Per-beneficial eligibility | `get_observation` | observe | `fieldDecisionProjection` | none | none | none | `beneficialEligibility[]` with `eligible` and `reason` (`UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `RELEASED_TODAY`) | none | `src/farmbench/engine/beneficials.ts#beneficialFieldEligibility` | source-verified |
| Field pressure profile | `get_observation`; `scout_field` | observe; field_work | `fieldDecisionProjection`; `scout_field` | none | none | `stand.cropStand`, `stand.gddAccrued` | `pestPressure: { profileId, profileName, kind, pressure, actionThreshold, economicThreshold, ... , enablingTool: 'scout_field' }` | none | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Expiry alert | `get_observation` tail | observe | `beneficialExpiryAlerts` | none | none | reads `field.beneficials` via the active predicate | alert id `beneficial:<fieldId>:<releaseId>`, severity high at ≤1 day, `enablingTool: 'release_beneficials'` | none | `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` | source-verified |
| Greenhouse status | `manage_greenhouse action=status`; `get_observation` | `greenhouseToolEntries` M/A/E; unconditional | `greenhouseToolEntries`; `buildObservation` | none | none | `field.greenhouseClimate` (optional) | `beneficialReleases` count, `diseaseFactor`, `nextTool` (`manage_greenhouse action=beneficials` when sticky ≥20 and a target exists) | none | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Next enabling tool | `get_observation` | observe | `fieldDecisionProjection` | — | — | — | `enablingTool: 'release_beneficials'` on releases/catalogue; greenhouse `nextTool` | — | as above | source-verified |

## Trace

1. `buildObservation` (`src/farmbench/engine/observe.ts`) builds each field's decision projection through `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`), which projects `field.beneficials` through `activeBeneficialReleaseView` and the cap through `beneficialCapSummary`.
2. `fieldDecisionProjection` also maps every published `BENEFICIAL_PROFILES` id through `beneficialFieldEligibility`, giving the agent a per-field boolean plus refusal reason without having to infer hidden gates.
3. `catalogues.beneficials` is assembled directly from `BENEFICIAL_PROFILES`, the same authority `releaseBeneficials` and the greenhouse handler read, so prose and settlement cannot drift on efficacy/cost/persistence.
4. The same observation also publishes the field's selected `pestPressure.profileId` / `profileName` / `kind`, which the agent joins to `targetPestIds`.
5. Delivery of "next enabling tool" is present on the catalogue entry (`release_beneficials`), on active release records, on expiry alerts, and on the greenhouse status `nextTool`.
6. Gap: `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`) does not include `beneficialReleases`; an agent using only that read sees no releases. The primary `get_observation` and `scout_field` reads do disclose them.

## Findings linked

- BI-09 (Low): the `beneficials` profit opportunity is advertised under default availability whenever any field and positive cash exist, even when no field has a crop with a target guild; `strictAvailability` is false by default.

## Status

- Evidence class: `source-verified` (current source); no runtime probe.
- Outcome: orientation works; runtime status not re-probed.

