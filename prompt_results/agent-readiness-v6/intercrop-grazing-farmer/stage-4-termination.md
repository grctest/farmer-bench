# Stage 4: Termination — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`terminate_intercrop` (`M/A/E`) with `fieldId`/`field_id`: minimum age, one-time termination, per-cover N credit, residue, forage removal, zoned-field behavior and year-boundary timestamps; distinct from `terminate_crop` work-order cover termination.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `terminate_intercrop` in `intercroppingToolEntries` (`M/A/E`, order 153) | source-verified |
| Provider schema / fallback / aliases | Closed keys `fieldId`/`field_id` | source-verified |
| Dispatcher validation | Direct engine validation of companion state and age; night mutation refusal | source-verified |
| Handler | Calls `terminateIntercrop(state, fieldId, clock)` | source-verified |
| Engine mutation | Year-aware age ≥ `INTERCROP_MIN_TERMINATION_AGE_DAYS`; one-time `terminatedYearIndex`/`terminatedDay`; `applyNutrients` with `profile.nitrogenCreditKgHa`; residue += 0.6 × biomass; `forageKgHa = 0` | source-verified |
| Scheduler / Night caller | Direct mutation; no work order | source-verified |
| Persisted state / invariants | Termination timestamps and soil N persist across year boundaries; `assertSoilState` holds | source-verified |
| Observation / alert | `get_intercrop_status` reports `terminationEligible` and `coverTerminationReady` | source-verified |
| Ledger / NAV / scoring | No direct ledger line; N and residue change later yield/quality | source-verified |

## Positive path

An eligible companion is terminated once, banked with its profile N credit and residue, and removed from competition.

## Negative / guard path

`UNKNOWN_FIELD`/`PRECONDITION_FAILED` for no companion, already terminated, or too young; `UNKNOWN_PRODUCT` for a bad stored companion id; no partial soil mutation on rejection. **L-60-4:** companion cereal rye does not receive the immobilization penalty applied by the standard cover path.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#terminate_intercrop
- src/farmbench/engine/intercropping.ts#terminateIntercrop#coverTerminationReady#INTERCROP_MIN_TERMINATION_AGE_DAYS#INTERCROP_PROFILES
- src/farmbench/engine/soil.ts#applyNutrients#coverCropNitrogenCredit
- src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-60-4 (Low)** — companion rye bypasses published immobilization penalty.
