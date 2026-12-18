# Wet holding and heating

Docs basis: `lat.md/crop-operations.md#Hauling and storage`,
`lat.md/crops.md#Crop quality and rotation memory`, `lat.md/marketing-channels.md`.
Source: `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/drying.ts`,
`src/farmbench/engine/market-system.ts`, `src/farmbench/engine/infrastructure-assets.ts`,
`src/farmbench/engine/crop-quality.ts`. Runtime: `/tmp/opencode/probe-spoil.ts`,
`/tmp/opencode/debug-wet-night.ts` (Bun 1.4.5, seed 1).

## Wet clock

`storage-logistics.ts#advanceWetHoldingClocks(inventory, elapsedHours)` ages every lot that
carries both `wetHoldingHours` and `wetHoldingLimitHours`, reports each limit crossing once,
and leaves everything else by reference. It is called from `market-system.ts` for every
market phase with that phase's elapsed hours, so a day adds ~24 h (morning 6, afternoon 5,
evening 4, night 9). Runtime:

- 10 h + 4 h -> 14 h with one `limitsReached` entry at the 12 h limit;
- 10 h + 1 h -> 11 h, no crossing;
- a lot without a clock and a zero-quantity lot are returned unchanged (same reference);
- negative elapsed hours raise `RangeError`.

`market-system.ts` turns `limitsReached` into a `WET_HOLDING_LIMIT` notice (id keyed by
lot and day) that points at Night shrink and `manage_storage` - so the limit is not silent.
The clock itself does not change moisture or grade; it feeds the Night shrink.

## Night shrink and wet-bin spoilage

`drying.ts#grainNightShrinkLoss` is the one shrink formula (market Night pass). Wet bins are
charged `wetBinSpoilageBu(quantity, min(24, max(1, wetHoldingHours)), rate, prep)` so each
Night settles at most one accumulated day (`drying.ts#wetBinNightHours`). Runtime at the
function level:

- a wet-clock lot shrank 12 bu versus 1 bu for an otherwise identical dry lot;
- a 12-point co-stored moisture spread added the capped 25% mixing share (251 bu total).

Full Night tick (real engine, no sale attempted): a 1,000 bu corn lot at 24% moisture,
20 wet hours, 28 C, in the opening grain bin, after four `endPhase` calls:

```
after night quantity 968 value 484000 hours 44 grade feed
wet notices [ "WET_HOLDING_LIMIT", "SILO_HEATING" ]
```

So wet lots are aged and debited on the Night tick even with no sale attempt, and the
downgrade is persisted on the lot.

## Stored crop quality

`crop-quality.ts#advanceStoredCropQuality` runs only on the Night phase from the agronomy
system (`agronomy.ts:2194-2201`). For grain it requires a `storability` record and a stored
date, then applies a monthly loss curve (storability 0.8 -> ~6%/month), reducing quantity
and value and possibly the grade. Runtime on a 16%-moisture lot at day 2:
1,000 bu/500,000c -> 996 bu/497,874c. Re-running the same Night applies nothing more
(idempotent by `storageLossPct`). Flower lots take the ornamental branch instead (see
03-flower-postharvest.md).

## Silo heating

`storage-logistics.ts#siloHeatingRisk(moisture, temperature, hours, oilseed)` is a pure
three-way gate:

| Grain thresholds | Moisture | Temperature | Hours |
|---|---|---|---|
| grain | > 20% | > 20 C | > 24 h |
| oilseed | > 15% | > 15 C | > 12 h |

Runtime: warm/wet/long is true, cold is false at the same moisture/hours, short holding is
false, oilseed fires at 16%/16 C/13 h, moisture 101 raises `RangeError`.

`market-system.ts` prices heating as a real one-night bushel loss
(`siloHeatingLossBu`, `SILO_HEATING_LOSS_RATE_PER_DAY` 0.002) and emits a `SILO_HEATING`
notice; it reads `lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C`.

`infrastructure-assets.ts#applyStorageCombustionNight` spreads heating to co-stored lots
(+6 wet hours) and emits `STORAGE_HEATING_CONTAGION`. It calls `siloHeatingRisk(..., 25,
...)` with a hard-coded 25 C - see S-1. Runtime with a lot recorded at **5 C** (26%
moisture, 30 h): the contagion notice fired, the clean mate gained 6 wet hours, while
`siloHeatingRisk(26, 5, 30)` is false. The two Night readers disagree about the same lot.

## Bin mixing

`storage-logistics.ts#binMixingSpoilageShare(spreadPct)` is zero up to the 2-point limit and
`min(0.25, (spread - 2) x 0.04)` above it; negative spreads raise `RangeError`.
`binMixingSpoilageLoss(quantity, share, prep)` is integer-safe and rejects a share outside
0..0.25. The share is consumed by `drying.ts#grainNightShrinkLossBase` at the Night pass -
there is no intake-time or sale-time debit (S-2).
