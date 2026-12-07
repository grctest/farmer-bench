# Verification

## Fixed evidence setup

- Seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no
  check chain, no model provider).

## Verified (source-verified)

- `mortalityCheck` (livestock.ts:181) has no caller; live mortality is
  `dailyMortality` (livestock-tick-helpers.ts:424) with
  `colostrumMortalityInputs` (livestock-tick-helpers.ts:306, livestock-tick.ts:1256).
- `calvingDue.dueDay` is published with `forecastOnly`
  (foundation.ts:679-691, observe-views.ts:2540-2546).
- Birth clock is `daysBred` in `advanceGestation`, gated on `phase === 'night'`
  (livestock-breeding.ts:263, 285).
- Breed handler ignores caller `gestationDays`/`sireBirthWeightKg`
  (registry-livestock-husbandry.ts:245-252).
- `livestockSaleGate` is called by animal-care, markets, registry-livestock,
  livestock-sales and livestock-depth outlets.

## Not verified

- Runtime breeding, conception, calving, weaning and sale behavior.
- Seeded profit, NAV, second-cycle repeatability, year-boundary births.
- C-04 (scratch-file count) was not independently re-counted.

## Search queries used

- `export (function|const) (conceptionProbability|dystociaRisk|...|mortalityCheck|...)`
- `SYNC_PROTOCOLS|COLOSTRUM_WINDOW_DAYS|BREEDING_WINDOWS`
- `mortalityCheck|advanceHerdGestation|advanceGestation\(|dystociaAtCalving|damSideDystociaRisk`
- `colostrumMortalityInputs|dailyMortality|giveColostrum|colostrumStatus`
- `sireBirthWeightKg|breedingInputs`
- `forecastOnly|calvingDue`
- `recordHerdBirth`
- `livestockSaleGate|export function (sellLivestock|sellLivestockProduct)`
- `wean|newbornHead|daysSinceBirth`

## Evidence summary

- source-verified: all findings.
- committed-artifact: 0 used.
- runtime-probed: 0.
- historical: dated prompt leads only.
