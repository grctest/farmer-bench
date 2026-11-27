# Stage 2: Scouting — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`scout_wildlife`: field aliases, standard scouting fee, noise bounds, bounded observations and creation of the optional wildlife seam.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `scout_wildlife` in `wildlifeToolEntries` (`M/A/E`, order 91.1) | source-verified |
| Provider schema / fallback / aliases | Closed keys `fieldId`/`field_id`, `noiseMultiplier`; field alias normalization at dispatcher | source-verified |
| Dispatcher validation | Unknown field, insufficient cash and bad noise handled in handler; night mutation refusal | source-verified |
| Handler | Charges `scoutingCostCents(field.acres)`, clamps noise to `[0.5,2]`, calls `wildlifeObservation` and `recordWildlifeObservation`, posts fee to `crop_protection`/`cash` | source-verified |
| Engine mutation | Appends a bounded observation and creates `field.wildlife` seam (controls empty) | source-verified |
| Scheduler / Night caller | Night `wildlifeFieldFactor` begins computing seeded damage once the seam exists | source-verified |
| Persisted state / invariants | Up to `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` records; ids `WS-year-day-n`; cash/ledger agree | source-verified |
| Observation / alert | `wildlifeAlerts` consumes fresh observations and names enabling tools | source-verified |
| Ledger / NAV / scoring | Fee posts once; damage changes yield/quality later | source-verified |

## Positive path

A paid scout returns noisy per-species pressure and appends a dated observation that drives alerts and treatment decisions.

## Negative / guard path

`UNKNOWN_FIELD`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`, `UNKNOWN_PRODUCT` are specific and non-destructive. **M-62-2:** the same call silently activates hidden seeded damage by creating the seam, because `wildlifeFieldFactor` returns 1 only when `field.wildlife` is absent.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#scout_wildlife
- src/farmbench/engine/wildlife.ts#wildlifeObservation#recordWildlifeObservation#wildlifeFieldFactor#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD
- src/farmbench/engine/scouting.ts#scoutingCostCents
- src/farmbench/core/rng.ts#RNG_STREAMS

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-2 (Medium)** — scouting activates latent damage.
