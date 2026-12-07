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
