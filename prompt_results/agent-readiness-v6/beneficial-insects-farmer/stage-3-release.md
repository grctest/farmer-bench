# Stage 3: Release — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`release_beneficials` and `manage_greenhouse action=beneficials`: schema aliases, phase locks, cash posting, bounded dated records, duplicate IDs and the under-cover prerequisite.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `release_beneficials` (`field_work`, `M/A/E`, order 24.6); `manage_greenhouse` (`field_work`, `M/A/E`, order 110.1) | source-verified |
| Provider schema / fallback / aliases | Closed keys `fieldId`/`field_id`, `beneficialId`/`beneficial_id`; greenhouse adds `beneficial` alias | source-verified |
| Dispatcher validation | `isBeneficialId` rejects unknown id for field releases; night mutation refusal | source-verified |
| Handler | `releaseBeneficials` then `releaseGreenhouseBeneficials` under cover; field result reports cost and first-target suppression | source-verified |
| Engine mutation | Cash posted to `crop_protection`/`cash`; `field.beneficials` appends a dated `BEN-year-day-n` record with `untilDay = min(365, day + persistence)`; greenhouse counter increments | source-verified |
| Scheduler / Night caller | Releases are synchronous; Night agronomy reads persisted records | source-verified |
| Persisted state / invariants | Cap 6 per field, record ids built from `releases.length + 1`; `assertStateInvariants` checks cash/ledger | source-verified |
| Observation / alert | `manage_greenhouse status` exposes the counter; field release records are not surfaced in reads | source-verified |
| Ledger / NAV / scoring | Cost posts once; NAV reflects cash and later quality changes | source-verified |

## Positive path

A valid, affordable beneficial id posts cash and appends a persistence-windowed release whose suppression is available to Night quality.

## Negative / guard path

`UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED` are specific and non-destructive. **M-61-3:** expired records are never pruned, so the cap counts historical releases and a repeat cycle can be blocked permanently.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#release_beneficials
- src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse
- src/farmbench/engine/beneficials.ts#releaseBeneficials#MAX_BENEFICIAL_RELEASES_PER_FIELD#beneficialFieldFactor
- src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials#greenhouseFor

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-61-3 (Medium)** — expired releases are never pruned before the cap check.
