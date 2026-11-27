# Stage 2 — Date arithmetic

## Question

Do `infoNotExpired` and `offsetInfoDays` compute freshness boundaries correctly, and does the imagery chain actually use them?

## Intended contract (docs)

`lat.md/information-programs.md#Information dating:39-43` states that information artifacts carry their own date arithmetic so staleness is explicit, and names `infoDate`, `addInfoDays`, `compareInfoDates`, and `infoNotExpired` as the date/freshness primitives. `lat.md/core-primitives.md#Calendar:25-29` fixes the 365-day crop year. The audit asks for the live callers and the comparison boundary of `infoNotExpired`/`offsetInfoDays`.

## What works

- `--seed 1` primitive probe: `addInfoDays(infoDate(0,360), 10) = {yearIndex:1, day:5}`; `offsetInfoDays(infoDate(0,3), -5) = {0,1}` (clamped at day zero as documented); `offsetInfoDays(infoDate(1,2), -5) = {0,362}` (crosses year correctly); `compareInfoDates` returns `-1` for (day1,day2) and `0` for equal dates.
- `infoNotExpired({expiresDay:15}, infoDate(0,15)) = true` and `infoNotExpired(..., infoDate(0,16)) = false`: the boundary is `current <= expires`, i.e. the record is fresh through its expiry day inclusive (`src/farmbench/engine/info-state.ts:188-192`).
- `infoNotExpired` has live callers: `src/farmbench/engine/info-sensors.ts#activeSensors:150` (sensor expiry) and `src/farmbench/engine/info-subscriptions.ts#activeSubscriptions:128` (subscription expiry). The `<=` boundary is applied consistently to those records.

## What is broken or missing for an AI agent

- **`infoNotExpired` does not gate imagery freshness.** A caller search across `src/` found only the two callers above. `imageryAlerts` (`imagery.ts:302-307`) computes `now = yearIndex*365 + day`, `valid = orderedYearIndex*365 + validUntilDay`, and filters `now > valid`; `applyImageryPrescription` (`imagery.ts:225-230`) uses `order.orderedYearIndex !== clock.yearIndex || clock.day > order.validUntilDay`. Neither calls `infoNotExpired`, and neither builds an `InfoDate`. The doc-named freshness primitive governs sensors/subscriptions only.
- The imagery inline arithmetic duplicates the boundary as a strict `>` (stale) / `<=` (fresh), which happens to match `infoNotExpired`'s inclusive-expiry boundary, but because it is duplicated it diverged on year handling (stage 3/F5).
- `offsetInfoDays` is not used by the imagery chain at all; its live callers are in `src/farmbench/tools/registry/info-advice.ts:245` (advice `observedAt`) and the info-network layer. The agent cannot use it to compute a "refresh by" day for imagery through any tool.

## Fix

1. Give `ImageryOrder` a true `InfoDate` expiry (e.g. `validUntil: InfoDate`) built with `addInfoDays(infoDate(orderedYearIndex, orderedDay), revisitDays)` at order time, and replace the inline `now > valid` / `clock.day > validUntilDay` checks in `imageryAlerts` and `applyImageryPrescription` with `!infoNotExpired({expiresYearIndex, expiresDay}, now)`.
2. Expose the computed expiry and a `refreshBy` day in `get_imagery_status` so an agent can plan before expiry using the same primitive the engine uses.

## Evidence citations

`src/farmbench/engine/info-state.ts#infoDate:156-164`, `#addInfoDays:167-176`, `#compareInfoDates:179-181`, `#infoNotExpired:184-192`, `#offsetInfoDays:195-204`; `src/farmbench/engine/info-sensors.ts#activeSensors:145-158`; `src/farmbench/engine/info-subscriptions.ts#activeSubscriptions:123-136`; `src/farmbench/engine/imagery.ts#imageryAlerts:296-314`, `#applyImageryPrescription:225-230`; `src/farmbench/tools/registry/info-advice.ts:245`; `--seed 1` probe fields `stage2`, `stage3.yearBoundary`.
