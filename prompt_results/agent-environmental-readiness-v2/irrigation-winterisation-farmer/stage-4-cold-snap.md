# Stage 4 — Cold snap

Does a freeze actually burst an un-winterised system (`burstPipeOutcome`, agronomy coldSnap wiring)?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | burst notice and `repair_burst_pipe` tool |
| Reachable | Yes | Night phase agronomy tick |
| Executed | Yes | `burstPipeOutcome` called at Night (`agronomy-field-weather.ts:273-279`) |
| Effective | Yes | failed outcome pushes a `BurstRepairRecord` and notice (`:280-301`) |
| Observable | Yes | `BURST_PIPE` notice, `burstUntilDay` in status |
| Settled/durable | Yes | stamp + cost-posted marker persisted (`agronomy.ts:2123-2136`) |
| Repeatable/economical | Yes | one burst per field-year (notice-bounded) |

## Trace

- Cold-snap input: `coldSnap: frost || localWeather.tMinC < 0` (`agronomy-field-weather.ts:276`).
- Decision: `burstPipeOutcome({ winterised, overdue, coldSnap, day, yearIndex })`
  (`water-rights.ts:991-1010`); failure sets `burstUntilDay = absoluteDay + 21`.
- Persistence: Night maps the record onto the field with `applyBurstToField` and
  `burstCostPosted: true` (`agronomy.ts:2123-2136`).
- Physical gate: `pipeBurstIrrigationGate`/`applyBurstFromField` refuse irrigation until
  `repair_burst_pipe` clears it (`water-rights.ts:1077-1107`).

## What works

The burst is deterministic (not seeded): unwinterised + overdue + freeze ⇒ burst, stamped for 21 days,
and irrigation is physically refused during the window. This is a real consequence, not a notice.

## What is broken or missing

None found. (The burst fires at most once per field-year by notice id, which is documented intent at
`agronomy.ts:2154-2155`.)

## Source symbols

`src/farmbench/engine/water-rights.ts#burstPipeOutcome`,
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`. Evidence class: source-verified.
