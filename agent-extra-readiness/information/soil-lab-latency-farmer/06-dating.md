# Stage 6 — Dating

## Question

Does information-date arithmetic make result staleness explicit to the agent?

## Intended contract (docs)

`lat.md/information-programs.md#Information dating:39-43` names `infoDate`, `addInfoDays`, `compareInfoDates`, and `infoNotExpired` as the shared date arithmetic that makes staleness explicit. `lat.md/core-primitives.md#Calendar:25-29` fixes the 365-day calendar those helpers use.

## What works

- The helpers exist and are correct: `infoDate`/`addInfoDays`/`compareInfoDates`/`infoNotExpired`/`offsetInfoDays` in `src/farmbench/engine/info-state.ts:154-204`; `addInfoDays` and `infoNotExpired` have live callers in `info-sensors.ts:150`, `info-subscriptions.ts:128`, and `info-advice.ts:245`.
- The soil report does disclose age and a nominal window: `get_soil_report` returns `ageDays` (`observe.ts:843`) and `validityWindowDays:{minimum:730, maximum:1460, status:'provisional guidance; age is reported without expiry enforcement'}` (`:878-883`), plus `sampledAt`/`availableAt` (`:841-842`). `P1`: `ageDays 0 → 1 → 2` across polling.
- Lime freshness does read completed soil tests for a `lastSoilTest*` retest date (`observe.ts:947-977`), so the test date is used in at least one freshness calculation.

## What is broken or missing for an AI agent

- **Soil tests do not use the shared information-date contract.** `soil-test.ts` defines its own `SoilTestDate` and private `toAbsoluteRunDay` (`:122-126, 1090-1094`) and imports only `weekdayForRunDay`, RNG, clock, and soil; there is no `info-state.ts` edge. The documented dating helpers therefore do not make soil-test staleness explicit — they make *sensor/advice* staleness explicit.
- **Staleness is disclosed but never enforced.** The report's own `status` string says "age is reported without expiry enforcement" (`P1`); `infoNotExpired` is not applied to a soil-test record anywhere in `src/`. A 3-year-old test can still produce a nitrate credit in the advisory path (`observe.ts:628-644` filters only on availability, not on a freshness window).
- **`compareInfoDates` is a published helper with no live caller.** Grep across `src/` finds only its definition (`info-state.ts:179`); the audit prompt explicitly treats a documented helper with no caller as a defect.

## Fix

1. Express `SoilTestDate` as `InfoDate` and route `addSoilTestBusinessDays`/`toAbsoluteRunDay` through `addInfoDays`/`compareInfoDates`, giving `compareInfoDates` a real production caller and one calendar implementation.
2. Apply `infoNotExpired` (or a soil-test-specific window built on it) in `get_soil_report` and `get_corn_mrtn_n_rate_band`: set `nitrateCredit.available:false, reason:'test_expired'` past the published window and stop subtracting it from the MRTN band.
3. Surface a single `staleness` field on each test (`fresh|aging|expired`, `ageDays`, `expiresAt`) rather than a `validityWindowDays` object whose own status admits it is not enforced.

## Evidence citations

`src/farmbench/engine/info-state.ts#infoDate:154-164`, `#addInfoDays:166-176`, `#compareInfoDates:178-181`, `#infoNotExpired:183-192`; `src/farmbench/engine/soil-test.ts#SoilTestDate:122-126`, `#toAbsoluteRunDay:1090-1094`; `src/farmbench/tools/registry/observe.ts:628-644, 841-843, 878-883, 947-977`; `P1` field `validityWindowDays`.
