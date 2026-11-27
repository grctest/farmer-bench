# Stage 4: Installation — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`install_wildlife_control`: control aliases, cash posting, active-control pruning, record caps, unique ids and dated expiry.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `install_wildlife_control` in `wildlifeToolEntries` (`M/A/E`, order 91.2) | source-verified |
| Provider schema / fallback / aliases | Closed keys `controlId`/`control_id`, `fieldId`/`field_id` | source-verified |
| Dispatcher validation | `isWildlifeControlId` rejects unknown ids; night mutation refusal | source-verified |
| Handler | Calls `installWildlifeControl`, returns cost, targets and treatment-decision data | source-verified |
| Engine mutation | Prunes controls with `controlEfficacy <= 0`, checks `MAX_WILDLIFE_CONTROLS_PER_FIELD`, charges `acres * costCentsPerAcre`, posts ledger, appends `WC-year-day-n` with install dates | source-verified |
| Scheduler / Night caller | Night damage reads installed controls via `wildlifeFieldFactor` | source-verified |
| Persisted state / invariants | `field.wildlife.controls` persists; cash/ledger agree; `assertStateInvariants` holds | source-verified |
| Observation / alert | Status shows control id and remaining efficacy after installation | source-verified |
| Ledger / NAV / scoring | Cost posts once to `crop_protection`/`cash`; NAV reflects cash and later quality | source-verified |

## Positive path

A valid, affordable control posts cash, prunes expired controls and records a unique dated installation whose efficacy decays on schedule.

## Negative / guard path

`UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` are specific and non-destructive; no duplicate ids are created after pruning because ids include the pruned length.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#install_wildlife_control
- src/farmbench/engine/wildlife.ts#installWildlifeControl#controlEfficacy#MAX_WILDLIFE_CONTROLS_PER_FIELD#WILDLIFE_CONTROLS
- src/farmbench/engine/ledger.ts#postLedgerEntry

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage.
