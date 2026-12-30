# 05 — Wear: is cold-season wear really higher, and is it reachable?

**Stage question:** is cold-season wear genuinely higher than warm-season wear, and does a
machine working in the cold actually pay it?

**Evidence classes:** `source-verified` (`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/machinery-system.ts`), `runtime-probed`
(`probes/probe-cold-start.seed1.out` → `wear`, `coldWear`).

## The mechanics as written

`applyMachineWear(machine, {hours, wearFactor, weather})`
(`src/farmbench/engine/machinery.ts:252`):

```
baseWear   = hours * wearFactor * 0.1
wearPoints = min(5, baseWear * weatherWearMultiplier(weather) * (1 + overloadUplift))
condition  = max(0, condition - wearPoints)
```

`weatherWearMultiplier` (`machinery.ts:166`) gives 2.5 for muddy ground, 1.6 for frozen
ground, ×1.5 for `trafficOverride`.

`createMachinerySystem` (`machinery-system.ts:471`) builds the wear factor:

```
wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUplift) * (1 + foulingUplift)
```

with `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:154`). `appliedWearMultiplier` is stamped on the
machine after a cold tick (line 551/574) and is visible in `get_machinery_status`.

## Measured effect (runtime)

`applyMachineWear` on `row_crop_tractor_150` (condition 55) with 4 hours:

| Context | wearFactor | Condition loss | Relative to warm |
|---|---|---|---|
| warm, `weather` omitted | 0.5 | 0.20 | 1× |
| −1 °C (frozen), no override | 4 | 2.56 | **12.8×** |
| −1 °C (frozen) + `trafficOverride` | 4 | 3.84 | **19.2×** |
| −1 °C, factor 0.5 (flat counterfactual) | 0.5 | 0.32 | 1.6× |

Through the dispatcher (`coldWear`): winter diesel, `trafficOverride: true`, till order
active at day 300, soil −1 °C. After the afternoon tick:

- `lastProgressHours = 4.472951`, `engineHours 5800 → 5804.47`,
- `condition 55 → 50.70597` (**4.294 points**), `appliedWearMultiplier = 4`,
- per hour = 0.96 = `4 × 0.1 × 1.6 (frozen) × 1.5 (override)`.

So the cold multiplier *is* applied and *is* visible — `COLD_WEAR_MULTIPLIER` is not dead
code, it is a live value.

## What is broken or missing

1. **Reachability: cold wear only happens under `trafficOverride`.** A freezing field has
   `soilTrafficabilityReason === 'frozen'`, so `createMachinerySystem` puts the order in
   `frozenPaused` (`machinery-system.ts:284-309`) and **skips** the wear pass whenever
   `trafficOverride` is false. `machineCapabilityVerdict` also refuses `COLD_START_REFUSED`
   when summer diesel is aboard. Therefore the only way an agent can actually pay
   `COLD_WEAR_MULTIPLIER` is to create the order with `trafficOverride: true` *and* carry
   winter grade. The "doubled wear on machines worked in the cold" the prompt describes is a
   corner path, not a routine consequence.

2. **Effective multiplier vs the language.** For a given worked hour, cold is **8×** the warm
   `0.5` factor, not double. Once the frozen-ground multiplier (1.6) is applied it is
   **12.8×**, and **19.2×** under `trafficOverride`. The docs (`lat.md/machinery-labor.md`)
   and the test name ("cold wear doubles") still describe a doubling. Tiered constants —
   `FROZEN_WEAR_MULTIPLIER = 1.6`, `MUD_WEAR_MULTIPLIER = 2.5`, `COLD_WEAR_MULTIPLIER = 4`,
   `FORCED_WORK_WEAR_MULTIPLIER = 1.5` — stack multiplicatively and are easy to miss.

3. **Saturation.** `min(5, ...)` caps one tick's loss at 5 points. At 0.96 points/hour a
   5-hour cold pass already hits the cap; longer passes stop costing more.

4. **Stale test coverage.** `tests/unit/engine/w8-environmental-readiness.test.ts`
   "cold-start helper is the single risk source and cold wear doubles" only asserts
   `coldStartFailureRisk` and the ordering of `machineColdExposureLossPct`; it does not assert
   the multiplier at all. There is no test pinning `COLD_WEAR_MULTIPLIER = 4` or the 8× ratio.

## Fixes

- Decide the intended magnitude and record it once: e.g. keep `COLD_WEAR_MULTIPLIER` as the
  single cold multiplier, remove the frozen 1.6 from `weatherWearMultiplier` for the
  `isFreezingSeason` case (so cold wear is `COLD_WEAR_MULTIPLIER`, not
  `COLD_WEAR_MULTIPLIER × 1.6`), and update `lat.md/machinery-labor.md` to the chosen number.
- Note in `get_machinery_status` when a statement applies: `/appliedWearMultiplier` is only
  written on a cold tick, so a machine that never worked in the cold reports `null` — an
  observation of "4" is the proof, but there is no per-work-order preview of the extra wear.
- Add a regression test asserting the warm-vs-cold ratio, and a dispatcher-level test that a
  traffic-overridden cold pass records `appliedWearMultiplier > 1` and a condition drop.
