# Stage 1 — Orientation

**Question:** Can the agent see covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity and the next enabling tool?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_protected_structure_status` registered | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (order 144) | source-verified | Pass |
| `manage_greenhouse status` registered | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` line 38 | source-verified | Pass |
| `get_field_status` registered | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (order 1.5) | source-verified | Pass |
| `get_postharvest_status` registered | `cropAnimalExpansionToolEntries` | source-verified | Pass |
| Climate/humidity/disease factor published | `engine/greenhouse-climate.ts#greenhouseDiseaseFactor` line 196; `engine/observe-views.ts:1899` | source-verified | Pass |
| Sticky-card observations bounded | `engine/greenhouse-climate.ts#scoutGreenhouse`; `lat.md/v6-remediation.md` (bounded sticky-card noise) | source-verified | Pass |
| Alerts name enabling tools | `engine/observe.ts#buildObservation` line 2280; `observe-alerts.ts` | source-verified | Pass |

## Trace

- **Public tools:** the four named status reads plus `get_observation` and `get_crop_guide`.
- **Schema:** structure/greenhouse/postharvest entries in the expansion group; `manage_greenhouse` has a closed action enum with `vent`/`heat`/`closed` climate values.
- **Handler:** engine readers; no state mutation in status actions.
- **Observation:** structure records with covered acres/condition, climate rows with humidity and disease factor, postharvest line capacity, alerts with enabling tools.
- **Settlement:** none.

## What works

All four orientation surfaces are real registrations, and the climate disease factor is an engine helper projected into observation. The agent can see structure condition and postharvest capacity before committing capital.

## What is broken or missing

No single view merges structure climate, sticky-card counts, disease factor, transplant batches and line capacity. Sticky-card counts are deliberately noisy and bounded, so the agent must treat them as advisory; the observation does not label them `advisory` versus `priced`. Transplant readiness is published as an alert but not in `get_protected_structure_status`.

## Fix

Add a `protectedReadiness` block to `buildObservation` joining structure state, climate/disease factor, transplant batches and postharvest capacity, labeling sticky-card counts `advisory: true` with `enablingTool: manage_greenhouse action=scout`.

## Regression scenarios

- **Positive:** an enabled greenhouse with a ready transplant batch produces an alert naming `plant_transplants` and the line capacity.
- **Negative:** no structure and no line returns neutral/zero views without throwing.
