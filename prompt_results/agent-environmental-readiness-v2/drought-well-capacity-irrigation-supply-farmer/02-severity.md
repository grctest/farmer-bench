# Stage 2 — Severity

**Question.** Does `droughtSeverityForState` derive severity from active event state, not
a caller label?

## Verdict

**Yes — the gate reads persisted event state, and no caller label can move it. One
consistency gap: the climate-regime drought is not counted.** Evidence: `runtime-probed`
(pure helper + dispatcher), `source-verified`, `doc-verified`.

## Runtime evidence

`probe-readout-gates-energy.seed1.ts` evaluates the pure helper against the same seed-1
state:

| State | `droughtSeverityForState` |
|---|---|
| No event | 0 |
| Active drought event, severity `low` | 0.4 |
| Active drought event, severity `medium` | 0.7 |
| Active drought event, severity `high` | 1 |
| Expired drought event (`expiresAtTick: 0`) | 0 |
| `climate.regime.kind = 'drought'`, no event | 0 |

The helper (`src/farmbench/engine/water-rights.ts:393`) gates on
`isEventActive(state.events, 'drought', state.clock.ticks)`, selects the active interval
`startTick <= ticks < expiresAtTick`, and maps the event's persisted band through
`eventSeverityMagnitude` (`low` 0.4, `medium` 0.7, `high` 1.0 in
`src/farmbench/engine/events.ts:444-455`). An active-but-unmatched interval falls back to 1;
an absent event returns 0.

**Caller label is ignored.** The gate is called by
`assertIrrigationOrderGates` (`src/farmbench/tools/registry/field-work-irrigation-gates.ts:73`)
and `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:1797`) with
`droughtSeverityForState(state)`, never with a tool argument. At the public surface the
`irrigate_field` schema is closed (`schemaWithExtraArgs`, additionalProperties false), so
passing `{droughtSeverity: 0}` returns `VALIDATION_ERROR`; with a high event in state the
1.0 mm pass is still refused with `WELL_CAPACITY_EXCEEDED`. The pure helper's
`droughtSeverity` parameter on `checkIrrigationFeasibility` is an internal seam, and every
production caller derives it from state.

## Consistency gap

`droughtActiveForState` (`src/farmbench/engine/events.ts:471`) treats **either** an active
`drought` event **or** a `climate.regime.kind === 'drought'` year as drought, and the
agronomy ET path uses it (`src/farmbench/engine/agronomy.ts:1312,1985` multiplies `et0` by
1.5). `droughtSeverityForState` does not: a multi-year-drought regime raises ET without
discounting well capacity. On seed 1 a forged regime-only drought state measured 0. The
catalog regime band is 0.12 of the annual draw (`lat.md/weather.md#Climate regimes`), so
this is a real, reachable mismatch (F-04).

## How to fix

- Either fold the regime into severity (for example `Math.max(eventSeverity, regimeKind === 'drought' ? REGIME_BASELINE : 0)`)
  in `droughtSeverityForState`, or split the two concepts explicitly and document that the
  capacity cut is event-only.
- Keep `assertIrrigationOrderGates` and `applyIrrigateCompletion` on the single state
  helper (already true).

