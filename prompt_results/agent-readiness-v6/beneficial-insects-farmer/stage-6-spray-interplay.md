# Stage 6: Spray interplay — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

Sprays expire releases as advertised and avoided REI, drift, resistance, coverage and fuel costs are real rather than narrative.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` in `fieldWorkToolEntries` (`M/A/E`); `release_beneficials` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Closed spray keys include product/rate/window/override; no beneficial id on spray | source-verified |
| Dispatcher validation | Closed required alternatives for `spray_field` | source-verified |
| Handler | `applySprayWorkOrder` filters `field.beneficials` so active same-year releases end on the spray day | source-verified |
| Engine mutation | Spray residue, resistance, drift complaints and REI state persist; beneficial list is shortened once | source-verified |
| Scheduler / Night caller | `applySprayWorkOrder` runs on work-order completion; Night quality reads the cleared list | source-verified |
| Persisted state / invariants | `field.beneficials`, spray history and compliance violations persist | source-verified |
| Observation / alert | `buildObservation` exposes REI deadlines and spray warnings; no explicit "release expired" notice | source-verified |
| Ledger / NAV / scoring | Spray costs post through work-order settlement; avoided REI/drift/resistance/fuel costs are counterfactual, not settled savings | source-verified |

## Positive path

A broad-spectrum spray removes active beneficial releases on the same day, so chemical and biological control trade off in the persisted field state.

## Negative / guard path

A drip of avoided costs is narrative only: skipping a spray avoids its posted cost but also forfeits its `fieldPestQuality` reset, and no mechanism credits savings beyond the absence of a debit. No fixed-seed counterfactual was run.

## Exact source citations

- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder
- src/farmbench/engine/crop-interventions.ts#reiEntryOutcome
- src/farmbench/engine/application-constraints.ts#checkApplicationLabel
- src/farmbench/tools/registry/field-work.ts#spray_field#release_beneficials

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding; spray expiry is live. Avoided-cost economics remain unmeasured.
