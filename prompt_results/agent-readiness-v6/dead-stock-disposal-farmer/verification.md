# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/livestock-husbandry.ts`: `disposalClock` (1446), `staleDisposalClock` (1548), `LATE_DISPOSAL_FINE_CENTS` (1439), `disposalCompoundCharge` (1631), `advanceDisposalCompounding` (1658), `DISPOSAL_COMPOUND_CAP_CENTS` (1520), `DISPOSAL_COMPOUND_PATHOGEN` (1526), `DISPOSAL_COMPOUND_DEADLINE_DAYS` (1528), `disposalCompoundingPreview` (1588).
- `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` (42) and `finance-system.ts:176`.
- `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` (134), `chooseDisposalMethod` (735), `predationIntroductionMultiplier` (1032), `advancePredationNight` (868).
- `src/farmbench/engine/waste-system.ts`: deadline/compliance/fine/regs/liability/response/sampling/outcome symbols (350, 363, 403, 458, 772, 842, 887, 1037) and `advanceWasteNightTick` body.
- `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (450) and its call at 549; `finance/lending-night.ts:168`.
- Handler dispatch in `animal-care.ts` (655, 1678) and `predation.ts` (98).

## Evidence classes
- source-verified: all claims.
- historical: DS-01..04 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
