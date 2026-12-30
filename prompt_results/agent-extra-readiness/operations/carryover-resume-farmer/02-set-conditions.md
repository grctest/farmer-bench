# 2. Set conditions — does `setResumeConditions` record inspectable gates?

**Verdict: works, with a small validation gap.** The gate is stored on the
persisted work order, survives trips through the observation, and is cleared by
`action: clear`.

## What the design says

`lat.md/scheduler.md#Carry-over and resume` describes
`src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` and
`src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` as encoding
"why an order can restart". `ResumeConditions` is documented as a closed set:
`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`,
`smoke_index_max` and `lightning_clear`, with unknown keys rejected and numeric
keys bounded to agronomic ranges.

## What the code does

- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` registers
  `set_resume_conditions` (phase `M/A/E`) at order 44.
- The handler calls `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`
  (or `#clearResumeConditions` for `action: 'clear'`) and writes the returned
  order back into `state.workOrders`.
- `#parseResumeConditions` rejects unknown keys
  (`RangeError: unsupported resume condition: …`), requires `lightning_clear` to
  be a boolean, requires finite numbers for the rest, and range-checks
  `min_soil_temp` (`-50..50`), `max_soil_moisture` (`0..1000`), `wind_below`
  (`0..100`), `no_rain_next_ticks` (`0..365`) and `smoke_index_max` (`0..100`).
- `setResumeConditions` replaces any previous gate object
  (`{ ...order, resumeConditions: parsed }`); `clearResumeConditions` deletes the
  field and returns the original reference if absent.

## Probe evidence — `runtime-probed (dispatcher)`

`probes/probe-orientation-conditions.seed1.out`:

- Setting `{min_soil_temp: 99}` returns
  `VALIDATION_ERROR: "resume condition min_soil_temp is outside its valid range"`
  (the out-of-range rejection is real).
- Setting `{min_soil_temp: 50, wind_below: 0.5}` returns `OK` with the gate echoed
  as `gateEcho`, and the same object appears on the work-order row:
  `"resumeConditions": {"min_soil_temp": 50, "wind_below": 0.5}`.
- After `action: 'clear'`, `get_work_order_resume` flips from
  `action: "hold"` to `action: "resume"`.

## Gaps found here

1. **No paused-status guard.** The handler writes gates onto any found order,
   including `proposed`/`queued`/`active` orders (seen while exploring: a
   `proposed` order accepted `set_resume_conditions`). That is harmless today
   because only the paused re-validation reads the gate, but it means the tool
   can mislead an agent into thinking it configured a safeguard that is never
   consulted. Fix: return `VALIDATION_ERROR` unless `isPaused(order)`.
2. **Provider schema promotes irrelevant keys and hides the gate vocabulary.**
   `src/farmbench/tools/input-schema-fallbacks.ts` derives
   `set_resume_conditions`'s schema from the fallback inventory; the advertised
   properties are `conditions`, `work_order_id`, `order_id`, `action` mixed with
   unrelated keys (`soilTempC`, `soilMoistureMm`, `maxRatio`, `tempC`, …).
   `smoke_index_max` and `lightning_clear` are not named in the description even
   though the parser accepts them. Fix: declare a hand-written closed
   `inputSchema` for `set_resume_conditions` listing the six condition keys and
   `action: clear`.
3. The doc comment on `setResumeConditions` says it "attaches resume gates to a
   work order", while the tool description says "paused work order" — align the
   guard with the description (see gap 1).
