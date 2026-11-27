# Stage 5: Neutrality — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Fields without releases, expired releases, winter/year rollover and absent greenhouse seams must stay neutral and replay-stable.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| No-release factor | `beneficialSuppression`/`cropRelevantBeneficialSuppression` return 1 when no active release | source-verified |
| Expiry | `isActiveBeneficialRelease` checks `releasedYearIndex` and `untilDay`; sprays filter releases in `applySprayWorkOrder` | source-verified |
| Pruning | `releaseBeneficials` persists only active records plus the new one | source-verified |
| Year rollover | Old-year releases are inactive, so a new season can re-release | source-verified |
| Greenhouse absence | `greenhouseDiseaseFactorForDay` treats an absent seam neutrally | source-verified |
| Greenhouse counter | Capped at `MAX_BENEFICIAL_RELEASES_PER_FIELD` but stored as a bare integer with no date or decay | source-verified |
| Determinism | All release ids/dates are seeded from clock/state; no hidden RNG in release | source-verified |
| Ledger / NAV | No release means no crop-protection debit | source-verified |

## Positive path

An unscouted, unreleased field is bit-neutral; an expired release stops suppressing after its window and can be re-purchased next season.

## Negative / guard path

**L-61-2:** a greenhouse counter reaches the cap and then cannot be topped up, yet its biological suppression neither decays nor resets at year rollover, so the advertised "bounded window" does not hold under cover.

## Exact source citations

- src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease#beneficialFieldFactor#releaseBeneficials
- src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor#releaseGreenhouseBeneficials
- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-61-2 (Low):** undated greenhouse counter.
