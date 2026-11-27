# Stage 3: Release — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`release_beneficials` and `manage_greenhouse action=beneficials`: aliases, phase locks, cash posting, bounded dated records, unique ids, inventory lots and the under-cover prerequisite.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entries | `release_beneficials` (field_work, `M/A/E`, order 24.6); `manage_greenhouse` (field_work, `M/A/E`, order 110.1) | source-verified |
| Aliases | `beneficialId`/`beneficial_id`; greenhouse adds `beneficial`; `lotId`/`lot_id` | source-verified |
| Invalid-id handling | `isBeneficialId` rejects unknown ids; greenhouse no longer silently defaults an invalid id | source-verified |
| Prerequisites | Greenhouse requires an active `cropStand` and an enabled climate; else `NO_ACTIVE_CROP`/`NOT_FOUND` | source-verified |
| Engine mutation | `releaseBeneficials` posts `crop_protection`/cash, consumes a matching lot once, appends a dated record with `untilDay = min(365, day+persistence)` | source-verified |
| Cap / ids | Cap counts active records only; id from `uniqueBeneficialReleaseId(taken)` | source-verified |
| Crop gate | `beneficialTargetsCrop` rejects incompatible releases before charge in both handlers | source-verified |
| Dispatcher | `invokeToolCore` enforces phase locks; `normalizeToolArgKeys` mirrors snake ids | source-verified |
| Invariants | `assertCropAnimalCareState` caps only active releases and requires globally unique release ids | source-verified |
| Observation | Release result reports the same crop-relevant suppression used by settlement | source-verified |

## Positive path

A valid, affordable, crop-compatible organism posts one cash entry, optionally consumes one persisted lot, and creates a bounded release with a reported suppression factor.

## Negative / guard path

`UNKNOWN_PRODUCT`, `INCOMPATIBLE_BENEFICIAL`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED` are specific and non-destructive. Prior M-61-3 (expired records permanently exhausting the cap) is **closed**.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#release_beneficials
- src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse
- src/farmbench/engine/beneficials.ts#releaseBeneficials#isActiveBeneficialRelease#uniqueBeneficialReleaseId#MAX_BENEFICIAL_RELEASES_PER_FIELD
- src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
