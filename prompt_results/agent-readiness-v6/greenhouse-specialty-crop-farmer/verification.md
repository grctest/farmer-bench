# Verification

## What was verified
- All named symbols exist: `enableGreenhouseClimate`, `setGreenhouseClimate`, `advanceGreenhouseNight`, `scoutGreenhouse`, `greenhouseDiseaseFactor` (`engine/greenhouse-climate.ts`); `buildProtectedStructure`, `advanceProtectedNight`, `protectedYieldFactor`, `frostBufferC` (`engine/protected-cultivation.ts`); `raiseTransplants`, `useTransplantBatch` (`engine/transplants.ts`); `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:577`); `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:1663`); `buildPostharvestLine`, `processHarvestLot`, `postharvestProduceGrade` (`engine/postharvest.ts`); `settledLotPriceCents` (`engine/market-sale-paths.ts:474`); `greenhouseToolEntries`, `cropAnimalExpansionToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`; `assertGreenhouseState` (`engine/state/invariants-extra.ts:1002`).
- Night greenhouse pass runs on the climate seam and bills energy (`greenhouse-climate.ts:390-495`).
- Sticky-card scouting is bounded by `MAX_STICKY_COUNT` (`greenhouse-climate.ts:547-549`).
- `greenhouseDiseaseFactor` consumes sticky counts (GRH-03 resolved per notes) and `transplantAlerts` is published (GRH-05 resolved per notes); not re-reported.
- Dead aggregated-energy guard (GRH-L1) and bare scout cooldown code (GRH-L2) read directly.

## What was NOT verified
- No 365-day run, dispatcher probe, `bun test`, check chain, model provider or lat CLI.
- GRH-01 capital/energy repayment is unproven.
- Runtime frost/quality effects and postharvest capacity settlement.
- GRH-03/GRH-05 resolutions were taken from the prompt notes plus a symbol check, not a full re-trace.

## rg queries used
- `export (const|function) (enableGreenhouseClimate|setGreenhouseClimate|advanceGreenhouseNight|scoutGreenhouse|greenhouseDiseaseFactor)` over `engine/greenhouse-climate.ts`
- `export (const|function) (buildProtectedStructure|advanceProtectedNight|protectedYieldFactor|frostBufferC)`
- `export (const|function) (raiseTransplants|useTransplantBatch)`, `(buildPostharvestLine|processHarvestLot|postharvestProduceGrade)`
- `export (const|function) (greenhouseToolEntries|cropAnimalExpansionToolEntries|marketChannelsToolEntries|specialtyMarketToolEntries)`
- `assertGreenhouseState` over `engine/state/invariants-extra.ts`

## Evidence summary
- Source-verified: registry wiring, Night energy billing, dead guard, scout cooldown, bounded sticky counts.
- Committed-artifact: none.
- Runtime-probed: none.
- Historical: GRH notes used only as leads.

## Fixed setup
seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime not re-probed.

## Enhancement pass

Re-verified against current source:

- GRH-01: `buildProtectedStructure`, `advanceGreenhouseNight`, `scoreFarmRun` exist; energy debits at `greenhouse-climate.ts:454-462` and `:486-491`. Kept High, needs-runtime (no committed fixed-seed fixture; economics cannot be settled from source).
- GRH-L1: `greenhouse-climate.ts:477-493`; guard reads `state.ledger` (pre-loop) and matches a memo that is never written bare (`:457`, `:489`). Confirmed.
- GRH-L2: `greenhouse-climate.ts:539-541`. Confirmed.
- NEW-01: `chargeGreenhouseEnergy` returns unchanged when cash is short (`greenhouse-climate.ts:316-317`) - no payable, no notice.

Could not re-verify: any runtime frost/quality/postharvest settlement, the 365-day margin, or dispatcher acceptance; no probe was authorized. Queries used: direct reads of `greenhouse-climate.ts` (`:100-330`, `:380-570`, `:570-723`), `tools/registry/greenhouse.ts`, and `grep` for `assertStateInvariants` for the invariant context. Evidence classes: source-verified for all enhancement claims; runtime-probed none; committed-artifact none; historical only the prompt's GRH notes.
