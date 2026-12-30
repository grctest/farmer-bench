# 02 — Freezing detection: is the cold season detected in time?

**Stage question:** is the freezing season actually detected and signalled in time?

**Evidence classes:** `source-verified` (`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/scheduler/machine-capability.ts`,
`src/farmbench/core/calendar.ts`), `runtime-probed` (`probes/probe-cold-start.seed1.out` →
`pure.isFreezingSeason`, `calendar`).

## The authority

`isFreezingSeason(day, temperatureC)` (`src/farmbench/engine/machinery.ts:1595`):

```ts
if (typeof temperatureC === 'number' && Number.isFinite(temperatureC)) {
  return temperatureC < FROZEN_WORK_TEMPERATURE_C; // 2
}
return day <= 45 || day >= 330;
```

`Runtime-probed` values:

| Call | Result |
|---|---|
| `isFreezingSeason(300, 0)` | `true` |
| `isFreezingSeason(300, 5)` | `false` |
| `isFreezingSeason(200, -1)` | `true` (temperature overrides the calendar outside the band) |
| `isFreezingSeason(1)` (no reading) | `true` |
| `isFreezingSeason(300)` (no reading) | `false` |

## The seed-1 freeze calendar (runtime)

`weatherForRunDay` for seed 1, 365 days, mean = `(tMinC + tMaxC) / 2`:

- **89** days satisfy `isFreezingSeason(day, mean)` — the **first is day 276**, running to 365.
- The **calendar prior** (`day <= 45 || day >= 330`) covers **81** days: 1–45 and 330–365.
- Day 276 is exactly **December 1**: `CROP_YEAR_MONTHS` in `src/farmbench/core/calendar.ts:15`
  is `[3,4,…,12,1,2]`, so the crop year starts 1 March and `seasonForRunDay` returns
  `'winter'` from day 276 to 365. The temperature model and `seasonForRunDay` agree.

So the **calendar branch is wrong** for two reasons:

1. `day <= 45` is **1 March – 14 April (spring)**, not winter. In seed 1 those days average
   5 °C and `isFreezingSeason(day, temp)` says "not freezing".
2. `day >= 330` is **24 January**, missing 54 winter days (276–329) where the weather is
   genuinely sub-2 °C.

`daysUntilFreezingSeason(day)` (`src/farmbench/engine/machinery.ts:1603`) hard-codes the same
`330 - day`: on day 200 it reports 130 days when the actual first freeze is 76 days away.

## Who passes a temperature, and who does not

| Caller | Uses temperature? | Effect |
|---|---|---|
| `machinery-system.ts:375` (per-tick wear + `coldRisk`) | yes (`weather.temperatureC`, soil first) | correct |
| `machinery-system.ts:2721` `applyMachineColdExposure` | yes (weather mean) | correct |
| `machinery-system.ts:2412` `applyFuelColdNotice` | yes | correct |
| `machine-capability.ts:295` `COLD_START_REFUSED` | yes (field soil temp) | correct |
| `registry/machinery.ts:665` `get_machinery_status` | yes | correct |
| **`machinery-system.ts:2603` `applyMachineLayUp`** | **no — calendar only** | **bug** |

## Observed consequence (runtime)

`applyMachineLayUp` runs on the first Night tick when `isFreezingSeason(clock.day)` is true
without a reading. Seed 1 starts on **1 March**, so `day <= 45` makes it true:

- After three `end_phase` calls from a fresh `createRun({seed:'1'})`, the clock was day 2 and
  **10/10 machines were `laidUp: true`**, each with a `MACHINE_LAID_UP` notice and an
  8,500 c debit (`MACHINE_LAY_UP_COST_CENTS`, `src/farmbench/engine/machinery-system.ts:2513`)
  — **85,000 c** charged on day 1, in 5 °C weather.
- A laid-up machine is refused by `machineCapabilityVerdict`
  (`src/farmbench/engine/scheduler/machine-capability.ts:195`, `MACHINE_LAID_UP`,
  `enablingTool: 'unlay_machine'`), so the agent must pay **another 8,500 c per machine**
  (`unlay_machine`, `src/farmbench/tools/registry/machinery-logistics.ts:1763`) to work at all.
- Conversely, in the actual cold window (276–329) `applyMachineLayUp` does **not** fire, so
  unstored machines take cold-soak damage while the calendar-based "winter" work has not begun.

## Fix

1. Replace the calendar branch with the crop-year winter, e.g.
   `seasonForRunDay(day) === 'winter'` (or `day >= 276`), and drop the `day <= 45` clause; or
   better, make `isFreezingSeason` take the state weather everywhere, and keep the calendar
   only as an explicit `seasonForRunDay(day) === 'winter'` prior.
2. Fix `daysUntilFreezingSeason(day)` to match the same band.
3. Make `applyMachineLayUp` call the temperature-aware `isFreezingSeason(clock.day, temperature)`
   (it already has the weather seam available via `createMachinerySystem`), and gate automatic
   lay-up on at least one day of freezing temperature rather than a date.
4. Regression test: a fresh seed-1 run must not lay up any machine before the first
   temperature-freezing day, and must lay up by day 330.
