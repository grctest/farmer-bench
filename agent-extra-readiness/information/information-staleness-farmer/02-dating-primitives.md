# Stage 2 — Dating primitives

## Question

Do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock, and are the other documented date helpers usable?

## Intended contract (docs)

`lat.md/information-programs.md#Information dating:39-43` names four helpers on `src/farmbench/engine/info-state.ts`: `infoDate` builds a date, `addInfoDays` advances it, `compareInfoDates` orders artifacts, and `infoNotExpired` decides freshness. `lat.md/core-primitives.md#Calendar:25-29` fixes a 365-day crop year and the run-day↔calendar conversions. `lat.md/information-programs.md#Advice and rumours:7-11` and `#Professional consultations:51-54` say lag-shifted dates are how advice and consultation reply days are derived.

## What works

- `infoDate` validates year ≥ 0 and day 1..365 (`info-state.ts:156-164`); the probe's `infoDate(0,365)` returned `{0,365}`.
- `addInfoDays` is arithmetic on an absolute ordinal (`yearIndex*365 + day - 1 + days`) and correctly crosses the year boundary: probe `addInfoDays({0,360}, 10) = {1,5}` (`info-state.ts:167-176`).
- `compareInfoDates` orders correctly: probe returned `-1` for day 1 vs day 2 and `0` for two identical dates (`info-state.ts:179-181`).
- `offsetInfoDays` handles signed offsets and crosses year boundaries when the absolute result stays ≥ 0: probe `offsetInfoDays({1,2}, -5) = {0,362}` (`info-state.ts:195-204`).
- `infoNotExpired` is inclusive of the expiry day: probe returned `true` for current day 15 vs expiry day 15 and `false` for day 16 (`info-state.ts:184-192`). This matches the imagery order's own `clock.day > validUntilDay` rejection.

## What is broken or missing for an AI agent

- **`offsetInfoDays` silently clamps at absolute day 0.** Probe `offsetInfoDays({0,3}, -5) = {0,1}`, not a previous-year date. At the start of a season, `get_advice` with `lagDays: 3` would report `observedAt` as day 1, overstating freshness by two days. The helper is documented as "clamped at day zero" so this is intentional, but it makes early-season lag dating incorrect in absolute terms.
- **`compareInfoDates` has no production caller.** Grep across `src/` finds only its definition (`info-state.ts:179`); the audit's own probe is the only non-doc caller. A published helper named in `lat.md/information-programs.md#Information dating` with no live caller is a defect under the prompt's rules. (The sibling audit `agent-extra-readiness/information/soil-lab-latency-farmer/06-dating.md` independently records the same gap.)
- **The primitives are not used by the three artifacts in this lens.** `addInfoDays` is live only in `info-sensors.ts#createInstalledSensor:129`, `info-subscriptions.ts:108`, `consultation.ts:193`, `shop.ts:150,275` and `tools/registry/info-economy.ts:483`. Imagery computes `validUntilDay` inline (`imagery.ts:158`) and letters compute `dueDay` inline (`letters.ts:177`) — neither uses the shared contract. `offsetInfoDays` has exactly one caller, `tools/registry/info-advice.ts:245`, used only to populate a response field.
- **No tool lets an agent read an `InfoDate` directly.** The helpers are engine-internal; the agent sees `orderedDay`/`validUntilDay` on imagery and `arrivalDay`/`dueDay` on letters as raw numbers with no common `expiresOn` shape.

## Fix

1. Give `compareInfoDates` a real production caller by expressing imagery/letter expiry through `InfoDate` and routing comparisons through it (e.g. `compareInfoDates(current, expiry) > 0` in `imageryAlerts` and `lettersAlerts`).
2. Either remove the day-0 clamp from `offsetInfoDays` and extend `InfoDate.yearIndex` to negative years for lag dates, or document the clamp as a display-only artifact and stop using it for absolute observed-day math in `get_advice`.
3. Route `orderImagery`'s `validUntilDay` and `receiveLetters`' `dueDay` through `addInfoDays`, and publish a single `expiresOn: {yearIndex, day}` field on every dated record.

## Evidence citations

`src/farmbench/engine/info-state.ts#infoDate:156-164`, `#addInfoDays:167-176`, `#compareInfoDates:179-181`, `#infoNotExpired:184-192`, `#offsetInfoDays:195-204`; `src/farmbench/engine/imagery.ts:158`; `src/farmbench/engine/letters.ts:177`; `src/farmbench/tools/registry/info-advice.ts:245`; `src/farmbench/engine/consultation.ts:193`; `--seed 1` probe field `dating`.
