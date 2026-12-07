# Verification

Fixed setup: seed **42**, current ruleset (`realism_v1` per docs), opening scenario **standard diversified farm**, horizon **365 days**. Runtime: **not re-probed**.

## Verified

- `BENEFICIAL_PROFILES`, `releaseBeneficials`, `beneficialSuppression` and `cropRelevantBeneficialSuppression` exist and are wired (`src/farmbench/engine/beneficials.ts:24-383`).
- `release_beneficials` is registered at `src/farmbench/tools/registry/field-work.ts:1695-1770`; greenhouse releases dispatch through `src/farmbench/tools/registry/greenhouse.ts:127-213`.
- `fieldPestQuality` consumes the beneficial factor (`src/farmbench/engine/agronomy.ts:984-1024`, `1631-1674`).
- Greenhouse releases are dated records; `advanceGreenhouseNight` recomputes the active count, so `L-61-2` is not reproduced (`src/farmbench/engine/greenhouse-climate.ts:390-471`, `498-524`).
- Broad-spectrum insecticide passes remove field releases and clear greenhouse releases (`src/farmbench/engine/crop-operations.ts:1047-1076`).
- Beneficial input lots are real catalog products (`src/farmbench/catalog/data/products/bee_supply.json:65-124`).

## Not verified

- No dispatcher call, no 365-day run, no profitability run, no year-boundary run.
- Provider schema parity for `beneficialId`/`beneficial_id` and greenhouse-only `beneficial` was traced in handlers and alias tables, but not re-probed through an actual provider call.
- Economic payback of any release was not measured; only source arithmetic was inspected.

## Search queries used

Scoped to `src/farmbench` and `lat.md` with include filters:

- `release_beneficials|releaseBeneficials|beneficialId|beneficial_id`
- `fieldPestSuppression|fieldPestQuality|cropRelevantBeneficialSuppression|beneficialFieldFactor|activePestIds`
- `releaseGreenhouseBeneficials|activeGreenhouseBeneficialReleaseCount|beneficialReleases|GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS|advanceGreenhouseNight`
- `beneficials|beneficial` (application/crop operations)
- `beneficial` (catalog data products)

## Evidence summary

| Claim | Class | Source |
| --- | --- | --- |
| Lot consumed but full cash charged | source-verified | `src/farmbench/engine/beneficials.ts:159-201`, `223-233`; `src/farmbench/catalog/data/products/bee_supply.json:65-124` |
| Settlement uses one dominant guild | source-verified | `src/farmbench/engine/agronomy.ts:1655-1660` |
| Advisory treats targets as active | source-verified | `src/farmbench/tools/registry/field-work.ts:1756-1765` |
| Active view uses first target | source-verified | `src/farmbench/engine/beneficials.ts:272-276` |
| Greenhouse counter decays | source-verified | `src/farmbench/engine/greenhouse-climate.ts:402-471` |

## Finding counts

Critical 0, High 1, Medium 1, Low 1.
