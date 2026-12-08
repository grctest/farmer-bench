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

## Enhancement pass

Re-verified against the current tree (read/grep/glob only; runtime not re-probed).

- Confirmed: P2-H1 (`bufferMaskBlocked` still has no caller; `manureSetbackCheck` still halves rather than blocks), P2-H2 (grid soils seed from `field.soil`; no spatial file reads `zoneSoils`), P2-M1 (no wind into the zone spray), P2-M2 (alignment hard-coded 0.5; no `sharedEquipment`), P2-L1 (`zoneLabelCheck` has no call site), P2-L2 (log rate divides by full target acres).
- Corrected: P2-M3 - the `day * 4` arithmetic is still wrong across a year boundary, but the zone `reiUntilTick` has no reader at all and the zoned path never writes `field.rei`, so the gate never blocks in any year.
- New: NEW-01 (`workedFraction` is always 1 at a live zone commit, so the partial-pass rate cap never caps), NEW-02 (spillover increment can reach 0.25 per pair and the producer repeats per zone commit, saturating pest pressure in one tick).
- Not re-verified: runtime pest-spillover magnitudes, and the 365-day economic difference between a half-field 2x pass and a whole-field 1x pass.

Queries used: `bufferMaskBlocked|zoneLabelCheck|applyFertilizerToZones|applyManureToZones|applySprayToZones|spreadPestZoneToZone|coverageCappedRate` and `zoneSoils` over `src/farmbench`; `reiUntilTick|reiEntryBlocked` over `src/farmbench`; `newlyCompletedZones|commitZone|applyZoneCompletion`, `persistCoverageDirtyChunks|advanceWorkOrder` and `workedFraction` over `engine`; plus reads of `spatial-nutrients-spray-health.ts:480-1257`, `crop-zone-commit.ts`, `spatial/grid-tick.ts:240-1270`, `manure-application.ts:620-719`, `scheduler/work-orders.ts:1120-1400` and `spatial/weather-field.ts`.

Evidence summary: source-verified 9 (6 confirmed + 1 corrected + 2 new), committed-artifact 0, runtime-probed 0, historical 0.
