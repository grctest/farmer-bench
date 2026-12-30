# 04 — Cold snap: does a freeze burst an unwinterised system?

**Verdict: works — the burst is live, deterministic and consequential.** An unwinterised
irrigated field past day 280 that meets a sub-zero Night gets a `BURST_PIPE` notice, a
`burstUntilDay` stamp and a 65,000 c ledger bill.

## Wiring in the Night tick

`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (lines 240–292):

1. Gated on `context.completedClock.phase === 'night'` **and** `hasIrrigationSystem(...)`.
2. Reads `winterisationStatus({ winterisedYearIndex, winterisedDay, yearIndex, day })`.
3. Calls `burstPipeOutcome({ winterised, overdue, coldSnap: frost || localWeather.tMinC < 0,
   day, yearIndex })` (`water-rights.ts:1093`).
4. On a failed outcome, pushes a `BurstRepairRecord` to `burstRepairs` and a
   `BURST_PIPE` notice with `enablingTool: 'repair_burst_pipe'`, id
   `NOTICE-BURST-PIPE-<fieldId>-<yearIndex>` (once per field per crop year).

`localWeather` comes from `weatherForField(...)` against the persisted microclimate, so the
burst is decided on the same field-local overnight minimum the observation's
`winterisationFreezeForecast` reads (`observe-views.ts:2995`). The `frost` argument is the
active event flag. There is no seeded roll: the burst is deterministic given state and weather.

`src/farmbench/engine/agronomy.ts` (lines 2385–2398) is the sole stamp writer: it maps each
`BurstRepairRecord` into `applyBurstToField(field, outcome)` and sets `burstCostPosted: true`.

`src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` then posts the bill from the
same outcome authority (`burstIrrigationRepairOnceKey`, see [05-repair-cost.md](05-repair-cost.md)).

## Readings and runtime evidence (seed 1)

- Night 285 has `tMinC = -3.6` (`seedOneFreeze.night285MinC`); cold nights from day 275 through
  310 are present on seed 1 (36 of 36 days), so the end-of-season window is genuinely freezing.
- Pure outcome matrix (`pure.burstPipeOutcome`):

| winterised | overdue | coldSnap | failed | cost | burstUntilDay |
|---|---|---|---|---|---|
| true | true | true | false | 0 | — |
| false | false | true | false | 0 | — |
| false | true | false | false | 0 | — |
| false | true | true | **true** | **65,000** | **306** (285 + 21) |

- Dispatcher run: fresh seed-1 run, `buy_water_right`, clock set to day 285 morning, three
  `end_phase` calls to reach the Night:

```json
"burstNotices": [{
  "id": "NOTICE-BURST-PIPE-F-001-0", "day": 285, "phase": "night",
  "code": "BURST_PIPE",
  "message": "Unwinterised irrigation on F-001 burst in the freeze; emergency repair posted",
  "enablingTool": "repair_burst_pipe"
}],
"field": { "burstUntilDay": 306, "burstCostPosted": true }
```

- `get_winterisation_status` after the Night reports `burstActive: true`, `burstUntilDay: 306`,
  `enablingTool: repair_burst_pipe`.

## Physical consequence

`src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate` /
`applyBurstFromField` (line 1179) turn the stamp into a hard irrigation gate. In the probe,
with the field warmed so the order gate is reachable:

```json
"irrigateBeforeRepair": {
  "code": "PIPE_BURST_ACTIVE",
  "data": { "fieldId": "F-001", "burstUntilDay": 306, "enablingTool": "repair_burst_pipe" }
}
```

So the burst is not advisory: it refuses new irrigation orders until repaired (or until the
21-day window elapses — `burstActive` is `absoluteDay(clock) < burstUntilDay`).

## What works

- Freeze → burst → notice → stamp → ledger → irrigation refusal all fire on the public
  dispatcher path with no hidden wiring.
- A winterised field is immune even in a freeze (`burstPipeOutcome` false), and a warm night
  does not burst an overdue field.
- The Night is the **only** stamp writer; the repair tool only clears, so the state cannot be
  re-stamped by a read path (`source-verified`).

## Gaps / notes

- The burst is once per field per **crop year** (`NOTICE-BURST-PIPE-<field>-<yearIndex>`), so a
  repaired field cannot be burst again in the same season; see [06-recovery.md](06-recovery.md).
- The `frost || localWeather.tMinC < 0` rule uses a 0 °C threshold on the field-local minimum,
  while `lat.md/weather.md` describes frost separately; the field observation's
  `freezeRiskTonight` mirrors the same predicate in `winterisationFreezeForecast`, so an agent
  can see it coming. (`source-verified` + `doc-verified`.)
- No defect found in this stage.

## How to fix (if desired)

No correctness fix. Optionally include the exact night's `tMinC` in the `BURST_PIPE` notice
data so the agent can see why it fired; the notice currently carries only the message and the
enabling tool.

