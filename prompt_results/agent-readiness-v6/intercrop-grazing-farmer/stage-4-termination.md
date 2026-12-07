# Stage 4 - Termination

Terminate a companion after the minimum age and bank its per-cover nitrogen credit and residue.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Registered once at order 153 (`src/farmbench/tools/registry/intercropping.ts:86-131`). |
| Reachable | Pass | Direct path when the field has an unterminated companion; work-order fallback only when it does not. |
| Executed | Pass | Direct engine mutation; no work order needed on the companion path. |
| Effective | Partial | Banks full profile N and 60% of standing biomass as residue, but zeroes shared `forageKgHa`. |
| Observable/recoverable | Pass | Age and terminated-year refusals are `PRECONDITION_FAILED`; status shows eligibility. |
| Settled/durable | Pass | Soil N and residue persist; terminated year/day stamp persists. |
| Repeatable/economical | Partial | Replant immediately after termination repeats the full N credit after 30 days. |

## Trace

- **Tool/schema:** `terminate_intercrop` (`M/A/E`), domain `field_work` (`src/farmbench/tools/registry/intercropping.ts:89-93`). Handler reads `fieldId`/`field_id` (`96`).
- **Registration/availability:** order 153; no `available` predicate.
- **Handler:** finds an unterminated companion field, or a bound active/reserved `terminate_cover` order with a machine. If neither exists, returns `ENABLING_TOOL_REQUIRED` with `terminate_crop`/`start_work_order`. If a companion exists, it calls `terminateIntercrop` directly (`src/farmbench/tools/registry/intercropping.ts:97-129`).
- **Engine mutation:** rejects missing field/companion, already terminated, age below `INTERCROP_MIN_TERMINATION_AGE_DAYS` (30), or unknown profile. Applies the profile `nitrogenCreditKgHa` through `applyNutrients`, adds `biomassKgHa * 0.6` to residue, sets `forageKgHa: 0`, and stamps `terminatedYearIndex`/`terminatedDay` (`src/farmbench/engine/intercropping.ts:432-480`).
- **Scheduler/Night caller:** none on the direct path. The prompt's `C-60-1` claim that a terminate order is required was not reproduced: the companion branch is accepted without `boundTerminate` (`src/farmbench/tools/registry/intercropping.ts:103-125`).
- **Persisted state/invariants:** `field.soil`, `residueKgHa`, `forageKgHa`, `intercrop.terminatedYearIndex`, `intercrop.terminatedDay`.
- **Observation/alert:** `field:*:cover_ready` requires `terminate_intercrop` and is emitted only when `coverTerminationReady` (`src/farmbench/engine/observe-alerts.ts:1862-1873`); `get_intercrop_status` reports `terminationEligible`.
- **Ledger/NAV:** no cash posting. Soil N enters the nutrient pool; residue persists.
- **Source symbol:** `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `#coverTerminationReady`.
- **Evidence class:** source-verified.

## Distinction from standard cover termination

The direct companion path does not call `coverCropNitrogenCredit` or `residueFateCreditForBiomass`; it banks the fixed profile credit. The standard `terminate_crop` work-order path does call `coverCropNitrogenCredit` and optional residue fate in `src/farmbench/engine/crop-operations.ts:1390-1449`. The two credits are therefore not composed, matching the prompt's warning.

## Stage result

Termination is reachable and durable. It can destroy a separate cover-mix stand's shared forage (IC-60-3), and immediate replanting makes the per-cover credit repeatable within one year (IC-60-5).
