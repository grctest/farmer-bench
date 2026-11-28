# Stage 4: Termination — intercrop-grazing-farmer

## Stage verdict

Not functional (direct companion path blocked) — source-verified Critical C-60-1.

## Scope

`terminate_intercrop` (`M/A/E`) with `fieldId`/`field_id`; minimum age, one-time termination, per-cover N credit, residue, forage removal, zoned-field behaviour, year-boundary timestamps; kept distinct from `terminate_crop` cover work orders.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `terminate_intercrop` entry, order 153, phase `M/A/E` | source-verified |
| Reachable | **Blocked:** handler requires an active/reserved `terminate_cover` order bound to a machine; `createTerminateWorkOrder` returns `NO_CROP`/`NOT_A_COVER` for companion/cash-crop fields | source-verified |
| Executed | Engine `terminateIntercrop` would mutate, but handler returns `ENABLING_TOOL_REQUIRED` first | source-verified |
| Effective | `terminateIntercrop` banks `profile.nitrogenCreditKgHa` via `applyNutrients`, residue `biomassKgHa*0.6`, clears forage, stamps `terminatedYearIndex/Day` | source-verified |
| Observable | `terminationEligible` and observation cover-ready alert exist | source-verified |
| Settled | Engine path posts no direct cash; N enters soil pool | source-verified |
| Repeatable | One-time via `terminatedYearIndex` guard; second call returns `PRECONDITION_FAILED` | source-verified |

## Positive path (engine only)

Given an aged companion and no gate, `terminateIntercrop` terminates once, banking N and residue with year-aware timestamps.

## Negative / guard path

In the public tool path an agent with an aged companion receives `ENABLING_TOOL_REQUIRED` naming `terminate_crop`/`start_work_order`, but `terminate_crop` cannot create a qualifying order (only `cover_mix`/`alfalfa`). **C-60-1:** the advertised direct path cannot complete. **L-60-4:** companion rye credit bypasses the immobilization penalty.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 153)
- src/farmbench/engine/intercropping.ts#terminateIntercrop#coverTerminationReady#INTERCROP_PROFILES
- src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder#terminationAllowedForStand#COVER_TERMINATION_CROP_IDS#NOT_A_COVER
- src/farmbench/engine/soil.ts#coverCropNitrogenCredit; src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific findings

- **C-60-1 (Critical):** unreachable direct termination.
- **L-60-4 (Low):** rye immobilization penalty bypass.
