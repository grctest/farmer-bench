# 06 — Consequence: do blocked or forced passes cost the farmer?

**Stage question:** do blocked or forced work cause actual breakdowns, delays and costs — or
is the whole thing a notice?

**Evidence classes:** `runtime-probed` (`probe-mud-trafficability.seed1.out` → `scheduler`,
`forcedPass`, `consequence`), `source-verified`
(`src/farmbench/engine/machinery-system.ts`,
`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/scheduler/carry-over.ts`),
`doc-verified` (`lat.md/machinery-labor.md#Machinery wear`).

## Real consequences that exist

1. **Stopped dispatch (delay).** An active order on an untrafficable field is paused
   `paused_weather` with reason `field not trafficable` and zero hours/wear/fuel; it resumes
   on thaw (`consequence`: paused at 0 h, thawed → 4.717 h).
2. **21-day auto-cancel.** `AUTO_CANCEL_PAUSED_DAYS = 21`
   (`carry-over.ts:110`); runtime:
   a pause aged 21 days cancelled the order through `activate_work_order` with
   `WEATHER_WINDOW_CLOSED` (`"paused 21 days, past the 21-day cap"`).
3. **Forced work costs condition and fuel.** Saturated + override: 0.188 pts/h (3.75×) and
   +22.5% fuel; frozen + winter diesel + override: 0.96 pts/h (19.2×) and +13.5% fuel
   ([05-wear-and-fuel.md](05-wear-and-fuel.md)).
4. **Cold-start refusal.** Frozen field + summer diesel: `activate_work_order` returns
   `COLD_START_REFUSED` with `enablingTool: refuel` before any wear is posted
   (`forcedPass.frozenNoWinter`). This is the one real "you must prepare" consequence in the
   frozen path.
5. **Breakdown roll.** Every tick that works a machine rolls `breakdownHazard(machine, hours)`
   (`0.01 + 0.15 × (100−condition)/100 × min(1, hours/10)`, capped 0.25) through
   `machineBreakdownProbability` (cap 0.6) and `rollBreakdown`
   (`machinery-system.ts:431-520`). On
   seed 1 the opening-day warm till pass happened to break down after 5.497 h, setting
   `outOfService: true` and pausing the order with `pausedReason: "machine breakdown"`
   (`scheduler.warmBaseline`). A breakdown then costs the repair quote and downtime.
6. **Direct wet-compaction term.** `compactionAfterPass` adds 0.15 compaction when WFPS > 0.85
   (`crop-operations.ts:451-469`) and the
   pass writes compaction at completion (`crop-completion.ts:1203-1255`).
   This is a real yield-memory consequence of driving wet ground — but the 0.85 WFPS threshold
   has the same calibration problem as the trafficability WFPS gate (see below).

## What is broken or missing

1. **Mud does not raise breakdown probability directly.**
   `machineBreakdownProbability(base, {inRegime, neglectUplift, coldRisk})`
   (`machinery.ts:304-325`) has no weather/mud
   input. The only linkage is indirect: muddy work lowers condition, and a lower condition
   raises the next tick's `breakdownHazard`. There is no "working a saturated field can snap
   a shear pin" roll, even though `tillageImplementBreakageHazard` already exists for tillage
   frames (`machinery-system.ts:487-508`) —
   it ignores weather.
2. **The cold-risk uplift in the wear pass is unreachable for a frozen work order.**
   `coldRisk` is added to the breakdown probability in the wear pass
   (`machinery-system.ts:420-445`), but a
   frozen field with summer diesel is refused at activation (`COLD_START_REFUSED`), a
   winter-diesel machine has `coldStartFailureRisk = 0`, and a non-overridden frozen order is
   in `frozenPaused` and skipped. So the only way to roll that 0.25 is unreachable in normal
   play.
3. **Wet-task compaction gate is effectively dead.** `compactionAfterPass` uses
   `dynamicWaterFilledPoreSpace > 0.85`, which requires >340 mm on the opening loam
   (saturation 0.4 → 400 mm pore); normal field capacity is 200 mm. Like the trafficability
   WFPS ceiling, the "wet" branch does not fire.
4. **A blocked `start_work_order` is a harness error, not a consequence an agent can plan
   around** (F-01) — the agent gets `HARNESS_ERROR` instead of a `FIELD_NOT_TRAFFICABLE` with a
   reason and an enabling tool.
5. **No lost-yield / lodging penalty for a forced pass** on a standing crop beyond compaction.
   The prompt's "punish pushing through mud" is therefore mostly machine-life (condition, fuel,
   downtime) rather than crop-loss.

## Fixes

- Add a `trafficRiskUplift` to `machineBreakdownProbability` derived from
  `weatherWearMultiplier(weather) > 1` (e.g. `+0.02 × (multiplier − 1)`), and pass the field
  weather context through the breakdown call in `createMachinerySystem`; add the same to
  `tillageImplementBreakageHazard`.
- Derive the wet-compaction trigger from `plantAvailableWaterFraction` rather than WFPS.
- Register `TRAFFICABILITY` so the refusal is a domain verdict, not a harness error.
- If the doc is right that forced work should hurt the crop, add a wet-pass yield/lodging
  factor in `crop-completion.ts` keyed on the same weather context; otherwise state in the
  docs that the penalty is machine-only.

**Evidence class:** `runtime-probed` + `source-verified` + `doc-verified`.
