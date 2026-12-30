# 07 — Profit: does a fixed-seed 365-day year reward cold readiness?

**Stage question:** does a fixed-seed 365-day year reward cold readiness and punish ignored
freeze risk, or are failures cosmetic?

**Evidence classes:** `source-verified` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`,
`src/farmbench/runner/scenario-library.ts`, `src/farmbench/runner/lifecycle-drivers.ts`),
`runtime-probed` (`probes/probe-cold-start.seed1.out` → `profitLens`,
`coldExposureNight`, plus the resale-value arithmetic in `06-mitigation.md`).

## There are two different "cold-start profit" paths

### 1. `coldStartDriverCounterfactual` / `evaluateColdStartDrivers` — a **static** projection

`src/farmbench/runner/lifecycle-drivers-environmental.ts:2075`:

- Calls `coldStartFleetTransform(state, 'laid_up_winter')` and `(..., 'exposed_summer')`.
- The careful arm sets `condition = max(condition, 95)`, `laidUp: true`,
  `winterDiesel: true`, `outOfService: false`.
- The control arm sets `condition = min(condition, 35)`, `winterDiesel: false`,
  `outOfService: true`, `readyTick = now + 2 days`.
- Then it reads `machineryConditionRepairProjection(state)` and `computeNav(state)`
  **without advancing a single tick**.

`runtime-probed` on the seed-1 opening state:

```
id: cold_start, horizonDays: 365
careful.conditionPct 95, downtimeDays 0, nav 25,059,283
control.conditionPct 35, downtimeDays 20, nav 19,974,073
deltaNAVCents 5,085,210, deltaConditionPct 60, deltaDowntimeDays -20, pass true
```

Both rows report `proxy: false`. The numbers are exactly the transform constants
(`95`, `35`, `10 machines × 2 days = 20`) — the projection is a restatement of the input, not a
result. That is the "[High] 1-day condition proxy" caveat in the prompt notes, confirmed.

### 2. `runLensCounterfactual('cold_start', seed, days)` — a 365-day run with **no work**

`src/farmbench/runner/scenario-library.ts:896` runs two `runLifecycleDriver` arms of
`horizonDays = 365`. In `lifecycle-drivers.ts:955-960`, for `environmental_steward` /
`environmental_neglect` **when `options.lens !== undefined`** the driver goes to
`runPhaseLoop(driverId, seed, days, [], options)` — `chores = []`. That is the same
`runPhaseLoop` used for `noop_loop`: it advances 365 days and calls **no tools at all**
(no work orders, no `refuel`, no `lay_up_machine`, no `repair_machine`, no sales).

So even the "real" 365-day lens compared arms differ only in the fiat
`coldStartFleetTransform` applied to the opening state, then 365 days of a farm doing
nothing. It does not exercise the cold-start loop, the work loop, repairs, or revenue.

`runtime-probed` cost of the loop: one 5-day `runLifecycleDriver` call took 52,459 ms
(~10.5 s per simulated day), so 2 × 365 days is ≈ 2.1 hours. The 365-day arms were not
executed in this pass (`not-probed`); the control flow above is source-verified.

## What the real consequences are worth (bounded)

| Event | Cost/benefit | Evidence |
|---|---|---|
| One unprotected freezing Night | 2.84 condition points on `row_crop_tractor_150` (55 → 52.16); resale loss ≈ 196,218 c for that machine, ~106,545 c across the fleet | `runtime-probed` |
| Lay-up the whole fleet | 10 × 8,500 = 85,000 c | `runtime-probed` |
| Unlay the whole fleet | 10 × 8,500 = 85,000 c | `source-verified` |
| Day-1 auto lay-up misfire | 85,000 c, then another 85,000 c to undo, and every machine refused `MACHINE_LAID_UP` until unlaid | `runtime-probed` |
| Winter diesel premium | per-litre elevator pump premium over the yard price, only on the litres you can fit | `source-verified` |
| Cold-start refusal | order paused / activation refused, 0 c, 0 downtime | `runtime-probed` |

The cold soak and the lay-up cost are real NAV items. The gate and the breakdown branch are
not: one refuses the work for free, the other is unreachable.

## Verdict for this stage

**No meaningful fixed-seed 365-day reward/punish evidence exists for the cold-start edge.**
The benchmark's own profit lens either (a) reads a fiat condition transform without running
time, or (b) runs 365 days with no tool calls. What actually exists is a per-night
condition-loss mechanic and a day-1 auto-lay-up misfire that costs more than a night of
exposure.

## Fixes

- Mark `COLD_START_DRIVER_SPEC.proxy = true` (and let `coldStartRow` read it from the spec) or
  replace `coldStartDriverCounterfactual` with a real simulation.
- Give the lens a chore set: at least `plant_field`/`start_work_order`/`activate_work_order`
  in spring and a `refuel`/`lay_up_machine` policy arm, so the 365-day comparison includes
  work, repair and sale settle.
- Add a dispatcher-level `cold_start` regression that runs 3 winter days with two arms
  (lay-up vs none) and asserts the NAV delta from cold soak.
