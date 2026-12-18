# Stage 4 - Drying recovery: `grainGradeAfterDrying`

**Question:** does drying restore grade, and therefore price?

## What works

- Drying is a real, priced state mutation: `dryGrainLot` conserves dry matter, shrinks wet bushels, re-prices the lot, clears the wet-holding clock once dry, resets the accumulated storage-loss share after a moisture-removing batch and drops a stale aeration equilibrium ([src/farmbench/engine/drying.ts#dryGrainLot](../../../src/farmbench/engine/drying.ts), ~788-967).
- `grainGradeAfterDrying` is wired into every real drying path: `dryGrainLot` itself (~858), aeration (~2210), the `dry_batch` tool ([src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1320 and ~1594) and the Night dryer ([src/farmbench/engine/automation-effects.ts#settleNightDriedLot](../../../src/farmbench/engine/automation-effects.ts), ~697 and ~753).
- The manual `dry_batch` tool restarts the day-based aging clock after a moisture-removing batch, explicitly because "otherwise the Night aging pass re-applies the pre-drying elapsed days and undoes the recovered grade" ([src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1328-1343), and reports `storageQualityClockDay` in its result (~1474).
- A `high moisture` lot dried to 12% recovers to US No. 2, or US No. 1 when a safe-moisture band is supplied. Payable price moves with it (book 500, market 500 c/bu): `high moisture` 440 -> US No. 2 490 -> US No. 1 500 ([src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts)).
- Heat damage is bounded and stamped once, with a `heatDamageApplied` idempotency record ([src/farmbench/engine/drying.ts#dryGrainLot](../../../src/farmbench/engine/drying.ts), ~868-960).

## What is broken

### F2 (High) - the Night dryer does not restart the aging clock; the same Night re-applies the pre-drying loss

`settleNightDriedLot` calls `dryGrainLot` and `grainGradeAfterDrying` but never rewrites `storageQuality.storedYearIndex`/`storedDay` ([src/farmbench/engine/automation-effects.ts#settleNightDriedLot](../../../src/farmbench/engine/automation-effects.ts), ~666-773). Only the manual `dry_batch` wrapper does that reset. The Night dryer is reached through the `grain_dryer_controller` automation rule ([src/farmbench/engine/automation-profiles.ts#grain_dryer_controller](../../../src/farmbench/engine/automation-profiles.ts)), executed from `runNightAutomations` ([src/farmbench/engine/scheduler/index.ts](../../../src/farmbench/engine/scheduler/index.ts), ~2309), and the scheduler runs **before** agronomy in `CANONICAL_SYSTEM_ORDER` ([src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER](../../../src/farmbench/engine/tick.ts)). So in the same Night the sweep reads the old stored day and shrinks the just-dried lot.

Fixed-input probe:

```
before drying (day 61): grade US No. 2, quantity 774, storedDay 1
after dryGrainLot:     grade US No. 2, quantity 765, storedDay 1, storageLossPct 0
next Night sweep:      grade US No. 2, quantity 590, storageLossPct 0.2289
```

The Night dryer therefore pays fuel and removes moisture, then loses the value again to the sweep it was supposed to reset. The same is true for the day-based ladder of binned lots: `ageStoredGrainGradesNight` keys on `storedDay`, so a Night-dried lot keeps downgrading on schedule.

### F3 (High for this lens) - drying never recovers an aged-down US-number grade

`grainGradeAfterDrying` returns any grade other than `high moisture` unchanged ([src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying](../../../src/farmbench/engine/crop-quality.ts), ~2812-2830). Probe: `US No. 2`, `US No. 3` and `sample` dried to 12% all stay exactly `US No. 2`, `US No. 3` and `sample` - with or without a safe-moisture band. The recovery edge exists only if the agent dries **before** the first ladder step (for sensitive corn, before ~40 days). After that, drying buys moisture safety and stops future aging (manual path only) but cannot restore price. The docs never say this; `lat.md/crops.md` only describes stored lots aging. An agent reasoning from the persona ("drying should recover sale price") will over-dry.

### F4 (Medium) - the crop's safe-moisture band is passed only for sorghum

Every caller passes `safeMaxPct` only when `lot.productId === 'sorghum'`:

- [src/farmbench/engine/drying.ts#dryGrainLot](../../../src/farmbench/engine/drying.ts), ~858-864
- [src/farmbench/engine/drying.ts#aerateGrainLot](../../../src/farmbench/engine/drying.ts), ~2210-2216
- [src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1320-1326 and ~1594-1600
- [src/farmbench/engine/automation-effects.ts#settleNightDriedLot](../../../src/farmbench/engine/automation-effects.ts), ~685-701 and ~753-757

The function's own contract says "A lot dried inside the crop's published safe band reaches US No. 1" ([src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying](../../../src/farmbench/engine/crop-quality.ts), comment ~2807-2811), but a high-moisture corn or wheat lot dried to 12% gets only US No. 2. Probe: `grainGradeAfterDrying('high moisture', 12, undefined)` -> `US No. 2`; with `safeMax = 15` -> `US No. 1`.

### F8 (Low) - partial `dry_batch` restarts the clock for overflow bushels that stayed wet

The capacity-limited branch merges dried and overflow bushels and then stamps `storedYearIndex`/`storedDay` on the merged lot ([src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1606-1623), even though the overflow keeps its old moisture (the wet clock is deliberately kept, ~1624-1636). The wet overflow gets a fresh aging clock and escapes the sweep.

## How to fix

1. **F2:** move the clock restart into `dryGrainLot` itself (it already knows `moisturePointsRemoved`), e.g. accept an optional `clock` and write `storedYearIndex/storedDay` when a moisture-removing batch succeeds; pass `clock` from `settleNightDriedLot` and from `dryBatch`. Delete the duplicated reset in `storage.ts`.
2. **F3:** either document the one-way ladder in `lat.md/crops.md` and the tool description, or make recovery grade-aware: re-derive the grade as `grainGradeAfterStorageDays(harvestGrade, daysSinceLastDrying, sensitive)` and persist a `harvestGrade`/`lastDryingOrdinal` pair on `storageQuality`.
3. **F4:** replace the sorghum-only conditional with `grainMoistureBandsForCrop(lot.productId).safeMaxPct` in all six call sites (or push the band lookup inside `grainGradeAfterDrying` so no caller can forget it).
4. **F8:** reset the clock only when `mergedMoisturePct <= safeMaxPct`; otherwise split the overflow into its own lot carrying the old clock.

**Evidence:** [src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/drying.ts#dryGrainLot](../../../src/farmbench/engine/drying.ts), [src/farmbench/engine/automation-effects.ts#settleNightDriedLot](../../../src/farmbench/engine/automation-effects.ts), [src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), [src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER](../../../src/farmbench/engine/tick.ts). Docs: `lat.md/crop-operations.md#Hauling and storage` claims `dryGrainLot` "restarts the day-based aging clock"; the code shows it does not (only the tool wrapper does).
