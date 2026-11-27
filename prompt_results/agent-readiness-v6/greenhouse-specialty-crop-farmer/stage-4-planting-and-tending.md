# Stage 4 — Planting and tending

**Question:** Do `manage_greenhouse scout/beneficials`, `release_beneficials`, normal spray work orders, label/REI gates and weather windows change live pest/yield factors without leaking hidden pressure through sticky-card noise?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `scoutGreenhouse` / beneficial releases are tool-backed | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` lines 112,209; `tools/registry/field-work.ts#fieldWorkToolEntries` (`release_beneficials`) | source-verified | Pass |
| `greenhouseDiseaseFactorForDay` is seed/day/climate derived | `engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay` line 215; used in `observe-views.ts:1899` and `tools/registry/greenhouse.ts:209` | source-verified | Pass |
| Sticky-card noise bounded | `scoutGreenhouse` plus `lat.md/v6-remediation.md` | source-verified | Pass |
| Label/REI gates published | `tools/registry/w3-read-tools.ts#get_crop_protection_label`; `engine/application-constraints.ts` | source-verified | Pass |
| Beneficial insects affect live factors | `engine/beneficials.ts` (`BENEFICIAL_PROFILES`) consumed by agronomy/crop completion | source-verified | Pass |
| Weather windows gate work orders | `engine/field-weather.ts` / work-window checks in scheduler | source-verified | Pass |

## Trace

- **Public tools/actions:** `manage_greenhouse action:scout|beneficials`, `release_beneficials`, `plant_field`, `spray_field`, `get_crop_protection_label`.
- **Handler:** scout writes a bounded, noisy sticky-card observation; beneficial release mutates a field/greenhouse beneficials record; spray goes through the normal label/REI and weather-gated work-order path.
- **Engine mutation:** beneficials record, disease/pest factor inputs, chemical application record with label stamp.
- **Night caller:** `advanceGreenhouseNight` drifts humidity and disease factor; scheduler enforces work windows.
- **Observation:** sticky counts (advisory), disease factor, label/REI readout with enabling tools.
- **Ledger/NAV:** beneficial purchase and spray costs post; yield factor affects graded lot value.

## What works

Biological control is not cosmetic: beneficial profiles feed live pest/yield factors, while greenhouse scouting is bounded so an agent cannot reconstruct hidden pressure exactly. Label/REI and weather gates are shared with the crop path, so a protected crop cannot bypass compliance.

## What is broken or missing

Sticky-card observations are noisy *and* unlabeled as advisory; an agent may optimize against noise rather than the underlying disease factor. `scoutGreenhouse` and `release_beneficials` are separate tools with no combined "IPM decision" readout. No runtime probe confirmed that a beneficial release changes a realized yield factor for a specific seed.

## Fix

Mark sticky-card rows `advisory: true`, include the state-derived `diseaseFactor` and `beneficialPressureFactor` beside them, and add a combined `ipmStatus` view with `enablingTool: manage_greenhouse action=beneficials`.

## Regression scenarios

- **Positive:** release beneficials, then complete a harvest order → yield factor reflects the persisted beneficials record.
- **Negative:** a spray order inside the REI window returns a specific label code with no charge or application record.
