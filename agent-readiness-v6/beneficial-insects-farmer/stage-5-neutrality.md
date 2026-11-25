# Stage 5: Neutrality — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

Fields without releases, expired releases, winter/year rollover and absent greenhouse seams remain neutral and replay-stable.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `release_beneficials`/`manage_greenhouse` mutations; field/greenhouse status reads | source-verified |
| Provider schema / fallback / aliases | No special neutral-mode keys | source-verified |
| Dispatcher validation | Standard | source-verified |
| Handler | Greenhouse `status` filters fields with `greenhouseClimate !== undefined`; field reads return no beneficial block when none | source-verified |
| Engine mutation | `beneficialFieldFactor`/`beneficialSuppression` return 1 when no matching active release; year check (`releasedYearIndex === clock.yearIndex`) expires releases at rollover | source-verified |
| Scheduler / Night caller | Night quality folds a factor of exactly 1 for neutral fields | source-verified |
| Persisted state / invariants | Expired records remain in `field.beneficials` but do not affect factors; greenhouse counter does not reset | source-verified |
| Observation / alert | No stale-release alerts | source-verified |
| Ledger / NAV / scoring | Neutral fields keep standard-run quality/NAV | source-verified |

## Positive path

A never-sprayed, never-released field has beneficial factor exactly 1 and is bit-identical to a standard run.

## Negative / guard path

**L-61-4:** the greenhouse counter persists without date/decay, so disease suppression continues across seasons once releases are bought; **M-61-3:** expired field releases still consume the cap, which eventually blocks new releases.

## Exact source citations

- src/farmbench/engine/beneficials.ts#beneficialFieldFactor#beneficialSuppression
- src/farmbench/engine/agronomy.ts#fieldPestSuppression#createAgronomySystem
- src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor#releaseGreenhouseBeneficials

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-61-3 (Medium)** — stale field releases are retained.
- **L-61-4 (Low)** — greenhouse counter never decays or resets.
