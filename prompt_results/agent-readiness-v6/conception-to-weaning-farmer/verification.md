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

## Enhancement pass

Re-verified against current source (read/grep/glob only; no bash, no tests, no
dispatcher probe; runtime not re-probed under seed 42 / current ruleset /
standard diversified farm / 365 days):

- C-01: `mortalityCheck` (`livestock.ts:181`) still has no caller; live mortality
  is `dailyMortality` (`livestock-reserves.ts:196`) via
  `livestock-tick-helpers.ts:424` with `colostrumMortalityInputs` at `:305-309`
  and `livestock-tick.ts:1256-1265`.
- C-02: `calvingDue` (`foundation.ts:679-694`, `observe-views.ts:2540-2549`)
  remains `forecastOnly`; birth authority is `daysBred` in `advanceGestation`
  (`livestock-breeding.ts:79-86`) and the row is cleared at
  `livestock.ts:726-738`.
- C-05: caller `gestationDays`/`sireBirthWeightKg` are ignored and echoed
  (`registry-livestock-husbandry.ts:245-252,654-656`); the sire weight comes
  from the catalog/published curve (`:384-398`).
- NEW-01: `assistBirthLivestock` (`registry-livestock-husbandry.ts:859-878`)
  hard-codes one newborn and banks colostrum even when the calf is lost, unlike
  `livestock-tick.ts:1793-1829` which uses the litter curve.
- Stage-5 material claim corrected: colostrum has no NAV valuation (no
  scoring/valuation caller).

Could not re-verify without runtime: actual conception/calving/weaning outcomes,
seeded profit and NAV, second cycle, year-boundary births, realism_v1
cohort/individual attribution. C-04 (scratch-file count) was not re-counted.

Search queries used (in addition to those above): `mortalityCheck`,
`dailyMortality\(`, `calvingDue|forecastOnly`, `recordHerdBirth\(`,
`birthGain|expectedLitter|litterAccumulator`, `dystociaAtCalving`,
`assist_birth|assistBirth`, `parturition`, `damSideDystociaRisk`,
`export function dystociaRisk`, `colostrum` scoped to scoring/valuation files.

Evidence classes: all enhancement claims source-verified; 0 committed-artifact,
0 runtime-probed, 0 historical.
