# Stage 5: Efficacy — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

Control decay and stage-weighted damage through crop quality and harvest; a control must suppress only existing loss and never create damage.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No dedicated efficacy tool; `get_wildlife_status` shows `controlEfficacy` | source-verified |
| Provider schema / fallback / aliases | Read-only status keys | source-verified |
| Dispatcher validation | Read-only | source-verified |
| Handler | Status reports `controlEfficacy(control, clock)` and treatment decision per control | source-verified |
| Engine mutation | `wildlifeFieldFactor` computes seeded, species/vulnerability/stage-weighted damage from `wildlifePressure`, floors it with `economicThresholdPressure`, then applies the best matching control efficacy; result capped at `MAX_WILDLIFE_DAMAGE_SHARE` | source-verified |
| Scheduler / Night caller | `createAgronomySystem` passes `wildlifeFieldFactor(field, completedClock, seed)` into `fieldPestQuality` | source-verified |
| Persisted state / invariants | Controls/observations persist; damage factor is derived, not stored | source-verified |
| Observation / alert | Alerts use fresh noisy observations; truth stays hidden | source-verified |
| Ledger / NAV / scoring | Damage lowers quality/yield, which changes graded sale value and NAV | source-verified |

## Positive path

A targeted, non-expired control multiplies down the existing seeded damage for its species, raising crop quality relative to an unprotected field.

## Negative / guard path

No seam returns factor exactly 1; a control never adds damage because `bestSuppression` only reduces an already-existing loss. **M-62-2:** scouting creates the seam and therefore starts damage accrual from hidden truth, even when no control is installed.

## Exact source citations

- src/farmbench/engine/wildlife.ts#wildlifeFieldFactor#controlEfficacy#wildlifePressure#MAX_WILDLIFE_DAMAGE_SHARE#WILDLIFE_PROFILES
- src/farmbench/engine/agronomy.ts#createAgronomySystem#fieldPestQuality
- src/farmbench/engine/pests.ts#economicThresholdPressure

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-2 (Medium)** — damage begins on scouting, not only when protection is installed.
