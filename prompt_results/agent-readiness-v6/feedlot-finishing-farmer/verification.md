# Verification - feedlot finishing farmer

## What was verified

- Feeder purchase weight/age are state-derived, caller age flags ignored (`registry-livestock-sales.ts:1827-1848`).
- Gain tick is live and caps by `dailyGainCeilingKg` and feed share (`livestock-cohorts.ts:655-689`, `livestock-tick.ts:1870-1895`).
- `feedConversionAtWeight` is readout-only (grep: only `markets.ts`, `animal-care.ts`, `livestock-depth.ts`).
- Ration completeness and switch penalty are wired (`livestock-ration.ts:210,460`; `livestock-husbandry.ts:291,373`).
- Sale gate is the single authoritative check and rejects caller price args (`livestock-sale-gate.ts:405`; `registry-livestock-sales.ts:435-447`).
- F103-01 not reproducible: `breedable('feedlot')` null, `breedingSpeciesForHerd('feedlot')` null, explicit feedlot wean guard.

## What was not verified

- No 365-day run, dispatcher probe, `bun test` or check chain (not authorized / not run). Runtime "not re-probed".
- The full cash-posting tail of `sellLivestockProduct` beyond the gate and caller-arg checks was not read line by line.
- Feed cost and sale price were not simulated, so profitability is unproven.

## Search queries used

- `grep` over `src/farmbench/**/*.ts` for `FEEDLOT_PURCHASE_WEIGHT_KG|feedConversionAtWeight|dailyGainCeilingKg|function breedable|breedingSpeciesForHerd|FEEDLOT_NOT_BREEDABLE`.
- `grep` for `function evaluateRation|function rationSwitchPenalty|function livestockSaleGate|function sellLivestockProduct|function buyLivestock`.
- `grep` for `advanceAnimalsGrowth|rationSwitchPenalty\(|evaluateRation\(`.
- `grep` for `feedShare`, `weanedHead:`, `weanedHeadPremiumCents` helpers.

## Evidence summary

| Claim | Class | Anchor |
| --- | --- | --- |
| Purchase weight 380 kg and derived age | source-verified | `livestock-growth.ts:45`, `registry-livestock-sales.ts:1827-1835` |
| Gain capped by ceiling and feedShare | source-verified | `livestock-cohorts.ts:679-687` |
| FCR not in gain path | source-verified | `livestock-growth.ts:194`; readout-only grep |
| Feedlot not breedable | source-verified | `advanced-reproduction.ts:128-134`, `registry-livestock-sales.ts:1527-1541` |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

- Re-verified in current source: F103-N1 (`livestock-cohorts.ts:679-687`,
  `livestock-growth.ts:194-205`; readouts `markets.ts:1550`,
  `animal-care.ts:1391`, `tools/livestock/registry-livestock-depth.ts:621`);
  F103-N2 (`livestock-growth.ts:326-333`, `livestock-value.ts:278-291`,
  `weanedSaleProductId` `:242-254`); F103-N3
  (`livestock-cohorts.ts:677-687`).
- Prior lead F103-01 invalidated: `breedable('feedlot')` returns null
  (`advanced-reproduction.ts:128-134`) and `breedingSpeciesForHerd('feedlot')`
  returns null (`registry-livestock-sales.ts:1527-1541`).
- Could not re-verify: 365-day finishing economics and the full cash-posting
  tail of `sellLivestockProduct` - runtime not re-probed.
- Queries/reads used: `feedConversionAtWeight` grep across `src/farmbench`;
  `breedable(`; `breedingSpeciesForHerd(`; `weanedHeadPremiumCents`;
  `weanedHerdNavCents`; `weanedSaleProductId`; direct reads of
  `livestock-cohorts.ts:640-690`, `livestock-growth.ts:160-260`,
  `livestock-growth.ts:310-365`, `livestock-value.ts:273-292`,
  `advanced-reproduction.ts:100-135`, `registry-livestock-sales.ts:1790-1848`,
  `registry-livestock-sales.ts:1510-1546`.
- Evidence-class summary: source-verified - F103-N1/N2/N3 and the F103-01
  invalidation; runtime-probed - 0; committed-artifact - 0; historical - the
  prior F103-01 claim.
