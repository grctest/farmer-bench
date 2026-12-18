# Gate 3 - Progressive and bounded

Scope: holding, frost, cure, blight, flower decay, wear and debt must worsen
under explicit clamps with integer settlement, and the worst case must reach a
bounded terminal state.

## Published bounds

| Channel | Bound | Source symbol |
|---|---|---|
| Root holding window | `round(clamp((min+max)/48, 10, 30))` days; 14-day provisional fallback when the catalog profile is absent | `rootHoldingDays` (`crop-quality.ts:361-382`), `UNPUBLISHED_HOLDING_WINDOW` (`:358`) |
| Potato cellar rot share | 0..60% from warm/wet days past the window | `potatoCellarRotSharePct` (`crop-quality.ts:1237-1261`) |
| Cellar condition multiplier | 1..3 (warm/cold/dry + bruise/rot) | `rootCellarConditionMultiplier` (`crop-quality.ts:1190-1229`) |
| Clamp condition multiplier | protected 1, warm 1.8, wet 2.4, frozen 3 | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:269-276`) |
| Per-Night monthly root loss | clamp 0.01..0.6 (1%..60%) then cumulative 0.95 cap | `advanceStoredCropQuality` (`crop-quality.ts:1498-1517`) |
| Root bruise floor | `bruisePct/100` (0..0.5) x time factor, never below prior loss | `crop-quality.ts:1507-1517` |
| Frost per Night | `clamp(-tMinC * 0.005, 0, 0.05)` = 0.5%/sub-zero degree, 5% cap **per exposure call**; accumulated only through `storageLossPct` | `rootFrostExposureLossPct` (`crop-quality.ts:474-480`), `applyRootFrostExposure` (`:483-537`) |
| Sugar-beet sucrose/tare decay | sucrose -0.015%/day x clamp multiplier, tare +0.01%/day x multiplier, bounded by `SUGAR_BEET_QUALITY_BANDS` | `crop-quality.ts:1579-1612`, bands at `:256-262` |
| Flower vase-life decay | one grade step per decay interval, quantity loss capped at 5% per step, cumulative `storageLossPct` monotone | `advanceStoredCropQuality` flower branch (`crop-quality.ts:1275-1364`), `advanceFlowerQuality` (`flower-quality.ts:153`) |
| Machine wear | `min(5, hours x wearFactor x 0.1 x weatherMultiplier x (1+overload))` per pass; condition floor 0 | `applyMachineWear` (`machinery.ts:265-295`), `weatherWearMultiplier` (`:179-202`) |
| Breakdown hazard | `min(0.25, 0.01 + 0.15 x conditionFactor x hoursFactor)` standalone; uplifted total capped 0.6 | `breakdownHazard` (`machinery.ts:301-311`), `machineBreakdownProbability` (`:317-335`) |
| Work rate | 0 below `GROUNDED_CONDITION`, 0.8-0.9 in 40-69, 1.0 at 70+ | `machineWorkRateFactor` (`machinery.ts:375-382`) |
| Repair downtime | `max(1, base 2/4 + parts 0/2/5 - express 1 - yard 1)` days | `repairDowntimeDays` (`machinery.ts:1011-1039`) |
| Cold exposure | annual Night cap via `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; diminishing loss `1/(1+count*0.25)` | `machinery-system.ts:2639-2649` |

## Per-asset progression

### Potato
Bruised or blighted tubers enter the lot with a lower `storability` and a
`potatoCureOutcome` grade (`crop-quality.ts:961-997`). Each Night in storage the
same lot ages through `advanceStoredCropQuality`: storability loss is amplified
by the cellar multiplier (up to 3x), clamp condition (up to 3x), structure
condition (up to 2x) and ventilation (`1.5x` if off), clamped to 60% a month and
95% cumulative (`crop-quality.ts:1482-1517`). Frost exposure adds up to 5% a
Night. The terminal state is bounded: quantity rounds down and a zero-quantity
lot is dropped (`crop-quality.ts:1629-1631`), so the lot cannot go negative or
live forever.

### Beet
Sucrose falls and tare rises every stored Night (`crop-quality.ts:1579-1612`),
and the value factor is re-derived from those measured values, so a clamp
cannot keep its harvest premium. Warm/wet/frozen clamp stamps multiply the
decay. Frost reduces quantity/value directly. The same 95% cumulative and
zero-quantity drop bound the worst case.

### Flower
Vase life and damage drive one monotone grade ladder with a 5% per-step quantity
haircut (`crop-quality.ts:1339-1362`); a failed or absent cooler switches the
Night model to `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT`
(`flower-quality.ts:145-146`). Cull is terminal for the premium outlets and
routes to the cull channel or paid disposal.

## Findings on this gate

- **F-08-03 (carried, still open):** frost loss is capped per exposure call, not
  per season. `storageLossPct` accumulates, but the quantity haircut is
  `1 - lossPct` each Night, so repeated freeze nights compound beyond the 5%
  single-night intent. No seasonal cap exists in `applyRootFrostExposure`.
- **F-08-06 (new, Low):** potato `curingDays` is a stamp, not a process: it is
  stored on the lot and only used to default `clampHoldDays`
  (`storage.ts:2943-2945`) and appear in readouts
  (`observability.ts:319`). No decay or gate consumes elapsed curing days.

## Gate verdict

**Passes with a documented gap.** Every progressive channel is clamped and
integer-rounded, and the worst case terminates in a zero-quantity lot, a
grounded machine or a cull lot. The frost channel lacks a seasonal cap
(F-08-03).
