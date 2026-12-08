# Verification

## What was verified

- `give_colostrum` is registered (`foundation.ts:152`, handler 1090) and as a
  `manage_livestock` followup (`registry-livestock-followups.ts:1539`).
- `giveColostrum` (`livestock-nutrition.ts:431`) mutates only herd colostrum; no
  ledger/lot handling (CN-D).
- `COLOSTRUM_WINDOW_DAYS = 2` (38), `colostrumStatus` (351),
  `colostrumMortalityInputs` (372), `recordHerdBirth` (407),
  `resetColostrumForYear` (390) exist and are wired into the Night tick
  (`livestock-tick.ts:1256`, `livestock-tick-helpers.ts:306`).
- `mineralStatus` (186), `mineralBalancingDose` (285), `applyMineralTick` (134)
  exist; `herdStatus` publishes minerals (`foundation.ts:419`).
- `assessCopperRisk` (645), `assessCopperPoisoning` (528),
  `applyCopperPoisoning` (758), `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (98) exist.
- `dystociaRisk` (`livestock-ration.ts:609`), `dystociaAtCalving`
  (`livestock-husbandry.ts:635`), `advanceGestation` (`livestock-breeding.ts:69`),
  `advanceHerdGestation` (241) exist.
- Sale gates: `livestockSaleGate` (`livestock-sale-gate.ts:405`),
  `matchingWithdrawalActive` (`food-safety.ts:75`),
  `withdrawalTicksRemaining` (`livestock-health.ts:174`).

## What was NOT verified

- No dispatcher run, no `bun test`, no check chain, no model provider, no `lat`
  CLI. Runtime **not re-probed**.
- No 365-day fixed-seed run → persona profitability not established.
- A second birth cycle was not exercised.
- `realism_v1` cohort/individual attribution was read structurally, not run.

## Search queries used

Grep tool over `src/farmbench`: `give_colostrum|giveColostrum`,
`COLOSTRUM_WINDOW_DAYS|colostrumStatus|colostrumMortalityInputs|resetColostrumForYear`,
`assessCopperRisk|assessCopperPoisoning|applyCopperPoisoning|COPPER_TOXICITY_WITHDRAWAL_DAYS|mineralStatus|mineralBalancingDose|applyMineralTick`,
`dystociaRisk|dystociaAtCalving|advanceGestation|advanceHerdGestation|livestockSaleGate|matchingWithdrawalActive|withdrawalTicksRemaining`.

## Evidence summary

| Claim | Class |
| --- | --- |
| CN-D no cash trace | source-verified |
| CN-A/B/C/E/F resolved | source-verified |
| Colostrum cover drives mortality | source-verified |
| Persona profitability | not established |

## Fixed setup

Seed 42, current ruleset, standard diversified farm, 365 days, standard herd
detail (realism_v1 where noted). Runtime: **not re-probed**.

## Enhancement pass

Re-verified against current source (read/grep only; no bash, no tests, no
dispatcher probe):

- `giveColostrum` (`livestock-nutrition.ts:431-499`) and the `colostrumFollowup`
  handler (`registry-livestock-followups.ts:867-921`): still no ledger posting and
  no inventory-lot consumption. CN-D confirmed; the original line range was
  stale and is corrected.
- `colostrumMortalityInputs` (`:372-387`) is consumed at
  `livestock-tick-helpers.ts:305-309` and `livestock-tick.ts:1256-1265`;
  `dailyMortality` adds the uncovered share at `livestock-reserves.ts:250-255`.
- `COLOSTRUM_WINDOW_DAYS` (`:38`), `colostrumStatus` (`:351`),
  `recordHerdBirth` (`:407`), `resetColostrumForYear` (`:390`),
  `mineralStatus` (`:186`), `assessCopperRisk` (`:645`),
  `COPPER_TOXICITY_WITHDRAWAL_DAYS` (`:98`): all present at the cited symbols.
- `give_colostrum` registration `foundation.ts:152`, dispatch `:1090`, followup
  map `registry-livestock-followups.ts:1538-1540`, herd-status publication
  `foundation.ts:359-485`.
- New: `calvesMissed` accumulation (NEW-01) and the absence of any
  colostrum-replacer product in the catalog (feeds the improved CN-D fix).

Could not re-verify without runtime: whether the free colostrum leg changes a
365-day outcome, second birth cycle behaviour, and realism_v1 cohort attribution.
Runtime not re-probed (seed 42 / current ruleset / standard diversified farm /
365 days would be the fixed setup).

Search queries used: `giveColostrum|colostrumMortalityInputs|COLOSTRUM_WINDOW_DAYS|resetColostrumForYear|colostrumStatus`,
`give_colostrum`, `colostrum[-_ ]?replacer|colostrumReplacer|Colostrum`,
`colostrum` scoped to `products.ts`/`feed.json`, `recordHerdBirth\(`.

Evidence classes: all enhancement claims are **source-verified**; none are
runtime-probed or committed-artifact. No claim was invalidated.
