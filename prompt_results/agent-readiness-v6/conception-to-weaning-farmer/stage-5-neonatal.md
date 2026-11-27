# Stage 5 — Neonatal — conception-to-weaning

## Stage verdict

Partially functional.

## Scope

Use colostrum actions, minerals, shelter and lambing-preparation actions; trace the window, reserve/head integrity, missed calves, copper withdrawal and Night neonatal mortality into herd state and alerts.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `give_colostrum` in `manageLivestockFollowups` `registry-livestock-followups.ts:733`; foundation tools | Exposed | source-verified |
| Provider schema / fallback / aliases | `litres`, `head`, `calfId`, deficiency keys admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, `COLOSTRUM_WINDOW_DAYS` gate | Enforced | source-verified |
| Handler | `giveColostrum` `livestock-nutrition.ts:366` | Real handler | source-verified |
| Engine mutation | reserve consumed; chain-audit row written; `colostrumMortalityInputs` `:327` | Mutates | source-verified |
| Scheduler / Night caller | `dailyMortality` `livestock-reserves.ts:194` via `livestock-tick-helpers.ts:417` | Runs | source-verified |
| Persisted state / invariants | `assertLivestock`, `assertCareLedgers` | Guarded | source-verified |
| Observation | colostrum-window alert `observe-alerts.ts:1220` | Observable | source-verified |
| Ledger / NAV / scoring | no derived colostrum/labour debit; NAV via herd value | Partial | source-verified |

## Positive path

`colostrumStatus` (`livestock-nutrition.ts:306`) computes `neonatalCover`/`windowOpen` over a two-day window; `colostrumMortalityInputs` is now consumed by `livestock-tick-helpers.ts:296`, so an uncovered newborn raises Night mortality. `giveColostrum` writes a chain-audit row and the window alert names the action.

## Negative / guard path

`set_mineral_deficiencies`-style actions accept caller-invented deficiency labels rather than deriving from ration analysis, so a false deficiency flag can drive dosing. `give_colostrum` posts no derived vet/labour debit, so the action changes survival but not cash directly.

## Exact citations

- `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` (`:27`)
- `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` (`:306`)
- `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` (`:366`)
- `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs` (`:327`)
- `src/farmbench/engine/livestock-tick-helpers.ts` (`:296`, `:417`)
- `src/farmbench/engine/observe-alerts.ts` (`:1220`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| CW-05 | Medium | Deficiency flags are caller-supplied labels, not derived from ration analysis. |
