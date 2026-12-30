# 3. Condition check — does `resumeConditionsMet` gate on real state?

**Verdict: works.** The gate is evaluated against engine-derived observations,
and the caller cannot spoof the observed values through the tool boundary.

## What the design says

`lat.md/scheduler.md#Carry-over and resume` says `resumeConditionsMet` encodes
why an order can restart, and that decision order is: past-cap or closed window
cancels, operator pauses hold, smoke/lightning/trafficability hold with an
enabling tool, then unmet gates or a missing operator hold, and only then resume.
`lat.md/tools.md#Tool contracts and perception` and
`lat.md/runner-internals.md#Guards, limits, and validation` describe the
boundary refusal of caller-supplied condition fields.

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` checks each
  present gate against an `ObservedConditions` record: `min_soil_temp` blocks
  below the threshold, `max_soil_moisture` above, `wind_below` at/above the
  threshold, `no_rain_next_ticks` above, `smoke_index_max` above, and
  `lightning_clear: true` when a lightning window is open. A gapless order
  returns `true`.
- `#requireObserved` throws `RangeError` when any observed value is non-finite,
  so a corrupted state fails loudly instead of silently clearing the gate.
- Observations come from
  `src/farmbench/engine/scheduler/index.ts#observedConditionsForOrder`: it reads
  the field's persisted soil temperature and water, the seeded daily weather
  (`dailyWeather(seed, day)`), a 7-day seeded rain accumulation, and the
  Night-cached `workWindow.today` smoke/lightning seam plus a live wildfire-smoke
  event. It is not a caller value.
- The tool boundary rejects caller-supplied observed fields:
  `src/farmbench/tools/registry/scheduler.ts#hasCallerObserved` checks
  `soilTempC`/`soilMoistureMm`/`windMps`/`rainNextTicks` and `resume_work_order`
  returns `VALIDATION_ERROR` unless `dry_run: true`.
- `#resumeConditionsMet` is reached only through `#autoResumeDecision` (all
  resume paths) and `src/farmbench/engine/commercial-helpers.ts` (a gateless
  probe); `#predictedClearTick` is the advisory forecast reader.

## Probe evidence — `runtime-probed (dispatcher)`

`probes/probe-orientation-conditions.seed1.out`:

```json
"gateDecision": {
  "workOrderId": "WO-001", "allowed": false, "action": "hold",
  "decisionCode": "FIELD_NOT_TRAFFICABLE",
  "reason": "resume conditions are not met",
  "sunkCostCents": 0, "autoCancelPausedDays": 21
}
"resumeWithUnmetGate": {
  "code": "FIELD_NOT_TRAFFICABLE",
  "data": { "workOrderId": "WO-001", "action": "hold",
            "reason": "resume conditions are not met" }
}
```

Both the read-only check and the mutation path agree, and the mutation is
refused — the gate is not advisory. After `set_resume_conditions action: clear`,
`get_work_order_resume` returns `action: "resume"` and `resume_work_order` returns
`OK` and the order becomes `active`.

## Gaps found here

1. **The hold code is misleading.** An unmet resume *condition* is reported as
   `FIELD_NOT_TRAFFICABLE` rather than a gate-specific code. An agent that
   branches on the code may reach for `advance_one_day` (trafficability) instead
   of waiting for the soil/wind/rain gate. Fix: introduce a
   `RESUME_CONDITIONS_UNMET` decision code (keep `FIELD_NOT_TRAFFICABLE` for the
   actual trafficability hold).
2. **The observation is only checked once per evaluation.** `rainNextTicks` is a
   sum over the next 7 days, not a per-tick lookahead; `no_rain_next_ticks: 0`
   therefore means "no rain in the next 7 days", not "no rain in the next tick".
   The name is misleading in the published gate set. Fix or document.
3. Nothing else was found: the gate is real, state-derived and spawns no
   free-pass path through the tool boundary.
