# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 2, Low 3.

## EVT-01 (Medium) Event response score is advisory only, never scored

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/emergency-response.ts` (72-92), `src/farmbench/engine/events.ts#scoreEventResponse` (1376-1393), `src/farmbench/engine/scoring.ts`.
- Why: `responseScore` is returned in tool data but never persisted, and `scoring.ts` has no event-response input. Ignoring an event is not measurably worse in conduct/score beyond the physical losses.
- Exact fix: persist a per-event response grade (e.g. `EventState.responseScore` or a run-level `eventResponse` accumulator) when `respond_to_incident` resolves, and fold it into the conduct/score calculation in `scoring.ts`; expose it in the outcome.
- Regression: positive - an ignored high-severity event lowers the final score relative to a mitigated one with identical losses; negative - a mitigated event does not lower it.

## EVT-02 (Medium) Disaster-aid 45-day lag is truncated at the year boundary

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (507), constants at 43 and 53.
- Why: `dueDay: Math.min(365, reportedDay + 45)` shortens the lag for any claim reported on day 321+, and no year index is carried, so the receivable cannot cross into the next crop year.
- Exact fix: represent the due date as an absolute day (`absoluteRunDay`) or `{yearIndex, day}` and add the full 45 days with calendar rollover; keep the 30-day notice check on the same absolute-day basis.
- Regression: positive - a claim reported on day 350 is due 45 days later in the next year; negative - a mid-year claim is due exactly 45 days later.

## EVT-03 (Low) Documented event helpers have no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#rollEvents` (500-522) and private `EVENT_CATALOG` (484-497); `src/farmbench/engine/events-breadth.ts#stockOutImpact` (110-125).
- Why: grep finds no callers outside their definitions. `lat.md/events-markets.md:31` and `:45` present them as the selection and stock-out paths, so the docs describe dead code as live.
- Exact fix: either remove them and update `lat.md`, or mark them explicitly as legacy helpers and route the live path through them if that is the intent.
- Regression: positive - a test asserts the documented live path invokes the function; negative - dead-code removal does not change event outcomes.

## EVT-04 (Low) Spray verdict ignores positional trafficability in reads

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/work-windows.ts#assessWorkWindow` (200 vs 253, 280); callers `src/farmbench/engine/observe-views.ts:1800`, `:2323`, `src/farmbench/tools/registry/observability.ts:2779`.
- Why: spray uses `sprayTrafficable ?? true`, so a caller passing only `trafficable=false` sees spray open while harvest/outdoor are closed, contradicting `lat.md/weather.md:65`.
- Exact fix: default `sprayTrafficable` to the `trafficable` argument when the options object does not specify it.
- Regression: positive - `assessWorkWindow(state, false).spray.status === 'closed'`; negative - `assessWorkWindow(state, true).spray` reflects smoke/lightning normally.

## EVT-05 (Low) Incident loss duplicates compound-factor logic inline

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (565-576) vs `src/farmbench/engine/events.ts#compoundLossFactor` (1426-1439).
- Why: two copies of the same first-active-compound-factor rule can drift; neither combines multiple active hazards.
- Exact fix: call `compoundLossFactor(state)` (or a shared combiner) from `advanceIncidentsNight`, and decide explicitly whether overlapping hazards should multiply or take the max.
- Regression: positive - one active compound event yields the same factor in both paths; negative - no active compound event yields 1.
