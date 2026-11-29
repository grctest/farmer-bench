# Stage 2 — Release action and cost (`lady_beetle`)

**Gate: pass with gaps B-F1 (Medium), B-F2 (Low).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Public tool `release_beneficials` | `field-work.ts` (1339–1391) | source-verified |
| Dated release, target pest via profile, 30-day window | `beneficials.ts#releaseBeneficials` (119–206), record (167–173) | source-verified |
| Six-release cap on active records | `#releaseBeneficials` (137–143) | source-verified |
| Per-acre charge and single ledger post | `#releaseBeneficials` (157–186) | source-verified |
| Lot selection not forwarded | `field-work.ts` (1348–1364) | source-verified |

## Complete trace

`release_beneficials` validates field/product, crop compatibility, active cap, optional inventory lot and cash; charges `Math.max(1, round(acres × 1800))` with one balanced `crop_protection`/`cash` post, consumes a lot by one unit if present, writes a dated `BeneficialRelease` with `untilDay = min(365, day+30)`, and returns `costCents`, `releaseId`, `lotId` and suppression. Rejections post nothing. **B-F1 [Medium]:** the engine price is 1,800¢ **per acre**, not the flat 1,800¢ in the entity description (though the catalog discloses `costCentsPerAcre` and the result carries authoritative `costCents`). **B-F2 [Low]:** the handler reads only fieldId/beneficialId and calls `releaseBeneficials` with no `options`, so a caller cannot select a specific lot even though the engine accepts `lotId`. See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.
