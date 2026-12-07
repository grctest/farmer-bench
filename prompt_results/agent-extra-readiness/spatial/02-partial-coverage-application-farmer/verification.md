# Verification

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**: read/grep/glob/write only; no test runner, dispatcher probe, model provider or lat CLI.

## What was verified (source-verified)

- `applyFertilizerToZones`, `applyManureToZones`, `applySprayToZones`, `spreadPestZoneToZone` are reached from `applyZoneDECommit`, which is called by `scheduler/index.ts:1084,2467`.
- Targeted zones only are mutated (`crop-zone-commit.ts:560-570`, `836-886`, `1079-1094`).
- `bufferMaskBlocked` has zero callers.
- `manureSetbackCheck` returns a breach flag and 0.5 efficacy, not a block (`manure-application.ts:690-700`).
- The zone spray path supplies no wind or hail (`crop-zone-commit.ts:730-739`).
- Deposits land in `zoneSoils` (`crop-zone-commit.ts:871-886`), which no grid code reads.

## What was not verified

- Actual 365-day economic difference between half-field 2x and whole-field 1x.
- Whether the spray tool blocks a setback at booking time (the tool-side label context was not fully traced).
- Runtime pest-spillover magnitudes.

## Queries used

- `grep "applyFertilizerToZones|applyManureToZones|bufferMaskBlocked|sprayDamageForDeposit|spreadPestZoneToZone"` over `src/farmbench`
- `grep "zoneLabelCheck|sprayDriftTransport|applySpilloverProducer"` over `src/farmbench/engine`
- `grep "workedFraction|zoneSoils"` over `src/farmbench`

## Evidence summary

| Claim | Class |
| --- | --- |
| Deposit is zone-local | source-verified |
| Buffer mask dead | source-verified |
| Manure breach non-blocking | source-verified |
| Weather not coupled to zone spray | source-verified |
| Pest spillover live but directionless | source-verified |
| Zone deposit not in grid quality | source-verified |

## Verdict

Partially functional. Local deposit/damage and pest spread work; buffer respect and weather coupling do not, and the settled quality path is disconnected from the partial application.
