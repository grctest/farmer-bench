# Stage 1 - Orientation

Question: does `get_field_status` expose accumulated chilling hours, the crop requirement and the satisfied flag before the agent commits to a winter crop?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Accumulated hours exposed | Yes, `vernalizationReadout` publishes `hours` | `src/farmbench/engine/observe-views.ts:538-554` | source-verified |
| Requirement exposed | Yes, `requiredHours` | `src/farmbench/engine/observe-views.ts:543` | source-verified |
| Shortfall exposed | Yes, `shortfallHours` | `src/farmbench/engine/observe-views.ts:547` | source-verified |
| Satisfied flag exposed | Yes, via progress/satisfied in the observability projection | `src/farmbench/tools/registry/observability.ts:1001-1035` | source-verified |
| Enabling tool named | Yes, `get_field_status` | `src/farmbench/engine/observe-views.ts:552`; `src/farmbench/tools/registry/observability.ts:1031` | source-verified |
| Per-field fraction in a projection | Yes | `src/farmbench/engine/observe-views.ts:1959-1962` | source-verified |
| Requirement is crop-specific | No: 600 hardcoded (winter wheat) for every vernalizing crop | `src/farmbench/engine/agronomy.ts:256`; `src/farmbench/engine/phenology.ts:134` | source-verified |

## Per-stage trace

- **Tool / schema:** `get_field_status` and the crop-guide/observability projection.
- **Registration / availability:** observability tool entries (`src/farmbench/tools/registry/observability.ts`).
- **Handler:** `projectFieldBlocks` (`src/farmbench/engine/observe-views.ts:1932`) and the observability action.
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** not applicable.
- **Persisted state / invariants:** `CropStand.vernalizationHours` (`src/farmbench/engine/phenology.ts:186`).
- **Observation / alert:** diagnosis text only when unsatisfied (`src/farmbench/tools/registry/observability.ts:1028-1034`).
- **Ledger / NAV:** none.
- **Source symbol:** `vernalizationReadout` (`observe-views.ts:538`), `vernalizationProgress` (`phenology.ts:979`), `vernalizationSatisfied` (`phenology.ts:1001`).
- **Evidence class:** source-verified.

## What works

Before committing to a winter crop the agent can read accumulated hours, the 600-hour requirement, the shortfall and whether GDD is currently gated, with the enabling tool named. That is enough to diagnose a stall.

## What is broken or missing

- The requirement shown is always the winter-wheat 600 hours, even for another vernalizing crop whose catalog declares a different requirement; the readout can be wrong for the crop actually planted.
- Two identical 600-hour constants live in different modules (`agronomy.ts:256`, `phenology.ts:134`), so a calibration change can silently diverge between the gate and the readout.

## Fixes

- Resolve the requirement from the catalog crop definition (with 600 only as the winter-wheat fallback) in the readout, the GDD gate and the stage gate.
- Keep one exported constant and import it everywhere.
