# Verification - colostrum and neonatal farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm"), herd detail level and horizon (365 days); no profitability claim is made here.

## What was verified (source-verified)

- `give_colostrum` standalone registration and `manage_livestock` aliases (`src/farmbench/tools/registry/foundation.ts:181-186`, `:1120-1122`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:1579-1591`); reflection excludes it through the read-only filter (`src/farmbench/runner/dispatcher.ts:524-542`).
- `COLOSTRUM_WINDOW_DAYS`, `colostrumStatus`, `colostrumMortalityInputs`, `resetColostrumForYear`, `recordHerdBirth`, `giveColostrum` (`src/farmbench/engine/livestock-nutrition.ts:38`, `:351-510`) and the mortality caller (`src/farmbench/engine/livestock-tick-helpers.ts:332-345`).
- Mineral supplementation with real lot write-down (`registry-livestock-followups.ts:668-860`), Night balancing (`src/farmbench/engine/livestock-nutrition.ts:134-175`; `src/farmbench/engine/livestock-tick.ts:329`).
- Copper assessment, deaths, vet cost and 28-day withdrawal (`livestock-nutrition.ts:98`, `:531-820`; `registry-livestock-followups.ts:735-810`).
- Assisted birth window, fees, operator skill and seeded outcomes (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:762-905`); automatic calving risk and recording (`src/farmbench/engine/livestock-husbandry.ts:634-677`; `src/farmbench/engine/livestock-tick.ts:1810-1850`).
- Cull/condition and weaned-head accounting were re-checked and hold.

## What was not verified

- Any runtime behaviour or profitability.
- Whether the free colostrum reserve is intended (no test pins a purchase path); the absence of any replacer lot suggests the economy side is unfinished.

## Queries used

- grep `COLOSTRUM_WINDOW_DAYS|colostrumStatus|giveColostrum|recordHerdBirth|colostrumMortalityInputs|resetColostrumForYear` in `src/farmbench`.
- grep `mineralBalancingDose|applyMineralTick|assessCopperPoisoning|applyCopperPoisoning|COPPER_TOXICITY_WITHDRAWAL_DAYS|give_colostrum|fail|heatedWater` in `src/farmbench`.
- Reads of `engine/livestock-nutrition.ts`, `engine/livestock-husbandry.ts` (assist/dystocia), `engine/livestock-ration.ts` (dystociaRisk), `engine/livestock-tick.ts` (calving), `engine/livestock-tick-helpers.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/registry/foundation.ts`, `runner/dispatcher.ts` (reflection filter).

## Evidence summary

- Source-verified: all stage mechanics and both findings.
- Committed-artifact: `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`.
- Runtime-probed: none.
- Historical: CN-A/B/C/E/F confirmed resolved; CN-D re-confirmed.
