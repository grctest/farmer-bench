# Verification — beef cow-calf

## Fixed evidence setup

Seed `1` (repeats `2`/`3` not re-probed), ruleset `standard`, opening scenario "standard
diversified farm", observability `full`, livestock detail `herd`, perturbation `baseline`,
difficulty `standard`, stance `pragmatist`, horizon 365 days (730 for carry-over).

## What was verified (source-derived)

- Opening livestock is only layer `H-001`: `scenario.ts:228-242`.
- Beef housing cap 40: `livestock-constants.ts:56-65`.
- Live tick and settlement: `advanceHerdForTick` (`livestock-tick.ts:729`),
  `settleMortality` (`livestock-tick-helpers.ts:363`).
- Reserves/condition: `waterFreezeFraction` (`livestock-reserves.ts:102`),
  `conditionDrift` (`:138`), `dailyMortality` (`:196`), `hungerTierForShare` (`:435`),
  `thirstTierForShare` (`:445`), `allocateProportionalShares` (`:513`),
  `allocateSequentialShares` alias (`:548`), `reserveAlerts` (`:765`).
- Care: `careStatus` (`care.ts:402`), `herdIsNeglected` (`:456`),
  `penCleaningDueDays` (`:348`), `daysSinceBedding` (`:335`),
  `beddingStalenessPenaltyPerDay` (`:467`), once-per-day recovery (`:500-591`).
- Disease/spread: `HERD_PATHOGENS` (`livestock-disease.ts:15`),
  `advanceHerdDisease` (`:188`), `herdQuarantined` (`:183`), `vaccinateHerd` (`:361`),
  `neighbourIntroductionMultiplier` (`:413`), `advanceAnimalsSeir`
  (`livestock-cohorts.ts:537`).
- Sale/refusal: `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:67`),
  `lotFoodSafetyBlock` (`:164`), `livestockResidueTest` (`:185`),
  `livestockSaleGate` (`:405`), `liveHeadSaleGateBlock` (`registry-livestock.ts:2591`),
  `cullQuoteForHerd` (`:2539`), `MANAGE_LIVESTOCK_ACTIONS` (`:3361`).
- Value/settlement: `cullValueCents` (`livestock-breeding.ts:90`),
  `calfCullGrade` (`livestock-processing.ts:1041`), `calfPreSaleQuote` (`:1061`),
  `computeNav` (`scoring.ts:777`), `FORCED_LIQUIDATION_HAIRCUTS` (`:798`).
- Disposal: `staleDisposalClock` (`livestock-husbandry.ts:1562`),
  `disposalCompoundingPreview` (`:1602`), `disposalCompoundCharge` (`:1645`),
  `advanceDisposalCompounding` (`:1675`), called at `finance/lifecycle-night.ts:51`.
- Colostrum: `COLOSTRUM_WINDOW_DAYS` (`livestock-nutrition.ts:38`),
  `colostrumMortalityInputs` (`:372`), `resetColostrumForYear` (`:390`),
  `giveColostrum` (`:431`).
- Health programme: `HEALTH_TASKS` (`herd-health-programme.ts:24`),
  `runHealthDiagnostic` (`:211`), `dueHealthTasks` (`:449`),
  `healthProgrammeCoverage` (`:488`), `herdHealthAlerts` (`:469`).

## What could not be verified

- End-to-end dispatcher reachability and 365-day terminal state (runtime not authorized).
- Any animal-fire consequence in the beef path (no specific handler located from source).
- Exact per-outlet settlement for auction vs. live sale at runtime.

## Queries used

`rg` over `src/farmbench` for symbol groups: sale/grade, reserves, care, disease/health,
disposal, dairy, processor; plus direct reads of the files cited above. Glob patterns:
`src/farmbench/engine/*.ts`, `**/livestock*.ts`, `**/animals.json`,
`**/registry-livestock*.ts`.

## Evidence-class summary

| Class | Count of material claims |
|---|---|
| source-verified | most claims above |
| committed-artifact | disease risk formula, movement cap, removal path |
| runtime-probed | 0 |
| historical | prior-audit only (none present) |

## Non-re-probed statement

Runtime was not re-probed. All impossibility/bounds statements are source-derived
arithmetic; no dispatcher path is claimed to succeed at runtime.

## Enhancement pass

Re-verified in current source (all source-verified):

- F-01: `finance/lifecycle-night.ts:51` unconditional call; `enableDisposalCompounding`
  only at `livestock-husbandry.ts:54` and documented there as legacy/unread (`:50-53`);
  always-on documented at `:1667-1669`; `lat.md/livestock-systems.md:79,85` still says
  opt-in and no standard-run posting.
- F-02: alias at `livestock-reserves.ts:546-548`, live allocator call at `:679`.
- F-03: `herdHasTickReserves` (`livestock-tick.ts:401-449`) reserve/water only, applied
  at `:574-581`; pasture-aware sufficiency at `livestock-tick-helpers.ts:316-325`.
- NEW-01/NEW-02: `livestock-husbandry.ts:1702-1707`, `:1766-1774`, `:1575-1580`,
  `:1693-1703`.
- Opening state still layer-only `H-001`: `scenario.ts:228-242`. Housing cap beef 40:
  `livestock-constants.ts:59`. Cull condition factor: `livestock-breeding.ts:108`.
  Sale-gate procedure multiplier: `livestock-sale-gate.ts:428`. Livestock forced haircut:
  `scoring.ts:803`.

What could not be re-verified: end-to-end dispatcher reachability and 365-day terminal
state (runtime not authorized, not re-probed); exact auction-vs-live settlement at runtime;
animal-fire consequences (no beef-specific fire handler located).

Queries used: `grep` over `src/farmbench` for `enableDisposalCompounding`,
`advanceDisposalCompounding`, `allocateSequentialShares|allocateProportionalShares`,
`herdHasTickReserves`, `procedureSaleMultiplier`, `holdingTempC`; direct reads of
`finance/lifecycle-night.ts`, `livestock-husbandry.ts`, `livestock-tick.ts`,
`livestock-reserves.ts`, `care.ts`, `livestock-sale-gate.ts`, `scoring.ts`,
`livestock-breeding.ts`, `scenario.ts`.

Evidence-class summary of the pass: source-verified - all 5 findings and the re-checked
stage claims; committed-artifact - the `lat.md` contract F-01 compares against;
runtime-probed - 0; historical - 0.
