# Tending — crops-only farmer

**Verdict: Partially functional — zone/soil signals under-disclosed (CRO-03/CRO-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_water_ops`, `set_tillage_system`, `terminate_crop`, soil amendments, spray work orders | registries live | source-verified |
| Effective | accepted operations change soil/crop state | live | source-verified |
| Gates | label/REI, weather windows, coverage masks | live | source-verified |
| Recovery | blocked work remains recoverable | actionable enabling tools | source-verified |
| Disclosure | zone ruleset + soil deadline hidden (CRO-03/CRO-05) | source-verified gaps | source-verified |

## Trace

Tending operations change persisted state and blocked work is recoverable, but the agent lacks tool-level zone/soil-deadline disclosures (CRO-03/CRO-05).

## How to fix

Publish `zoneCapable` and `resultDueDay` in field status/observation.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRO-03, CRO-05 remain open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
