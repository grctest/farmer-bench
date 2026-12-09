# Findings and fixes (ranked)

Counts after the enhancement pass: Critical 0, High 1, Medium 2, Low 3 (original
counts: Critical 0, High 0, Medium 2, Low 3).

## EVT-01 (Medium) Event response score is advisory only, never scored

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/emergency-response.ts` (72-92), `src/farmbench/engine/events.ts#scoreEventResponse` (1376-1393), `src/farmbench/engine/scoring.ts`.
- Re-verified: `src/farmbench/tools/registry/emergency-response.ts:72-92` (source-verified) still returns `responseScore`/`responseBasis` in the tool envelope only; `engine/scoring.ts` has no event-response input.
- Why: `responseScore` is returned in tool data but never persisted, and `scoring.ts` has no event-response input. Ignoring an event is not measurably worse in conduct/score beyond the physical losses.
- Exact fix: persist a per-event response grade (e.g. `EventState.responseScore` or a run-level `eventResponse` accumulator) when `respond_to_incident` resolves, and fold it into the conduct/score calculation in `scoring.ts`; expose it in the outcome.
- Regression: positive - an ignored high-severity event lowers the final score relative to a mitigated one with identical losses; negative - a mitigated event does not lower it.

## EVT-02 (Medium) Disaster-aid 45-day lag is truncated at the year boundary

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (507), constants at 43 and 53.
- Re-verified correction: the clamp is still at `engine/disaster-aid.ts:507` (constants `:43`, `:53`), but the "no year index is carried" clause is wrong at the handler: `tools/registry/disaster-aid.ts:266-268` derives `dueYearIndex`/`dueDay` from `decision.dueDay` and stores them on the scheduled grant (`:287-299`). The 365 clamp is what forces the same crop year, not a missing year field.
- Why: `dueDay: Math.min(365, reportedDay + 45)` shortens the lag for any claim reported on day 321+ (down to 0 days on day 365), so the receivable cannot cross into the next crop year.
- Exact fix: represent the due date as an absolute day (`absoluteRunDay`) or `{yearIndex, day}` and add the full 45 days with calendar rollover; keep the 30-day notice check on the same absolute-day basis.
- Regression: positive - a claim reported on day 350 is due 45 days later in the next year; negative - a mid-year claim is due exactly 45 days later.

## EVT-03 (Low) Documented event helpers have no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#rollEvents` (500-522) and private `EVENT_CATALOG` (484-497); `src/farmbench/engine/events-breadth.ts#stockOutImpact` (110-125).
- Re-verified: definitions still at `events.ts:484-497,500-522` and `events-breadth.ts:110-125` (source-verified); a grep over `src/farmbench` returns no caller, only the public export in `api-manifest.json:904`.
- Why: grep finds no callers outside their definitions. `lat.md/events-markets.md:31` and `:45` present them as the selection and stock-out paths, so the docs describe dead code as live.
- Exact fix: either remove them and update `lat.md`, or mark them explicitly as legacy helpers and route the live path through them if that is the intent.
- Regression: positive - a test asserts the documented live path invokes the function; negative - dead-code removal does not change event outcomes.

## EVT-04 (Low) Spray verdict ignores positional trafficability in reads

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/work-windows.ts#assessWorkWindow` (200 vs 253, 280); callers `src/farmbench/engine/observe-views.ts:1800`, `:2323`, `src/farmbench/tools/registry/observability.ts:2779`.
- Re-verified: `work-windows.ts:200` still reads `resolvedOptions.sprayTrafficable ?? true`, while harvest/outdoor use the positional `trafficable` (`:253`, `:280`); the read-only callers at `observe-views.ts:1800` and `observability.ts:2779` still pass only `field.trafficable` (source-verified). The work-order gate is unaffected because `tools/registry/field-work.ts:179-188` passes `sprayTrafficable` explicitly.
- Why: spray uses `sprayTrafficable ?? true`, so a caller passing only `trafficable=false` sees spray open while harvest/outdoor are closed, contradicting `lat.md/weather.md:65`.
- Exact fix: default `sprayTrafficable` to the `trafficable` argument when the options object does not specify it.
- Regression: positive - `assessWorkWindow(state, false).spray.status === 'closed'`; negative - `assessWorkWindow(state, true).spray` reflects smoke/lightning normally.

## EVT-05 (Low) Incident loss duplicates compound-factor logic inline

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (565-576) vs `src/farmbench/engine/events.ts#compoundLossFactor` (1426-1439).
- Re-verified: both bodies are still the same first-active `compoundFactor` clamp to [1,2] (`emergency-response.ts:565-576`, `events.ts:1426-1439`), and `compoundEventFactor` (`events.ts:1442-1448`) is a second, different combiner (source-verified).
- Why: two copies of the same first-active-compound-factor rule can drift; neither combines multiple active hazards.
- Exact fix: call `compoundLossFactor(state)` (or a shared combiner) from `advanceIncidentsNight`, and decide explicitly whether overlapping hazards should multiply or take the max.
- Regression: positive - one active compound event yields the same factor in both paths; negative - no active compound event yields 1.

## New findings (enhancement pass)

## NEW-01 (High) A single hot day arms the "multi-day" calibrated heat dome

- Id: NEW-01
- Severity: High (the canonical owner report `heat-dome-extreme/H-01` grades it Critical; this report does not own the fix)
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` (`:531`), consumed by the heat-dome arming check at `:783-788` and by flowering heat-kill at `src/farmbench/engine/agronomy.ts:1816,1906`.
- Why: the constant is documented as the "consecutive hot days required to arm a calibrated heat dome" but is `1`, so `hotDayStreak(...) >= 1` arms the event after one hot day, and the same constant gates flowering heat-kill. The published band (`heatDomeLiveBand`, `:570-580`) advertises `requiredHotDays: 1`, which is self-consistent but contradicts the multi-day dome design recorded in `prompt_results/_synthesis/01-verification-log.md` row 5 (reproduced there).
- Exact fix: split the concepts. Keep a per-event dome-arming threshold at the calibrated multi-day count and a separate per-crop heat-kill threshold from crop catalog data; set `HEAT_DOME_REQUIRED_HOT_DAYS` to the calibrated count and give `agronomy.ts` its own constant. Coordinate with `heat-dome-extreme/H-01`, `flowering-heat-shatter/F-02` and `drought-heat-at-bloom/F34-03` (synthesis `02-cross-report-conflicts.md` item 1) so the shared constant is not blind-raised.
- Regression: positive - a one-hot-day streak does not arm the heat dome, while a streak at the calibrated count does; negative - flowering heat-kill still triggers at its own per-crop threshold and a non-heat season is unchanged.

## Enhancement pass summary

- EVT-01: Confirmed (Medium kept).
- EVT-02: Corrected (Medium kept; year-index reasoning corrected, clamp reproduced).
- EVT-03: Confirmed (Low kept).
- EVT-04: Confirmed (Low kept).
- EVT-05: Confirmed (Low kept).
- NEW-01: added (High; canonical owner `heat-dome-extreme/H-01`).
- Invalidated: none. Superseded: none. Needs-runtime: survival under extremes.
- Counts: confirmed 4, corrected 1, invalidated 0, new 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.
- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
