# Stage 6 — Dating

## Question

Does information-date arithmetic make result staleness explicit to the agent?

## Intended contract

`lat.md/information-programs.md#Information dating:47-54`: information artifacts carry their own date arithmetic so staleness is explicit.

## Evidence

- **Source-verified:** `src/farmbench/engine/soil-test.ts#SoilTestDate` and private `#toAbsoluteRunDay` implement arithmetic locally; `soil-test.ts` does not import `src/farmbench/engine/info-state.ts` (`infoDate`/`addInfoDays`/`infoNotExpired`/`compareInfoDates`). Those helpers are live elsewhere (`info-sensors.ts:147`, `info-subscriptions.ts:125`, `imagery.ts:93-106`, `letters.ts`) — so the older claim that `compareInfoDates` has no caller is **stale** and not reported.
- **Source-verified:** `get_soil_report` publishes `ageDays` (`observe.ts:931`) and `validityWindowDays` (`:966-971`) but not an `InfoDate` or expiry decision for the credit; `get_corn_mrtn_n_rate_band` publishes `nitrateCredit.ageDays`/`halfLifeDays` (`:797-802`) with freshness attenuation inside `soilTestNitrateCredit:491-494`.
- **Runtime-probed:** report at day 1/3 returned `ageDays:0→2` and `validityWindowDays.status:'provisional guidance; age is reported without expiry enforcement'`; no `needs_retest` alert or expiry field appeared.

## Verdict

**Partial.** Age/freshness is visible and the credit attenuates, but soil tests do not participate in the shared info-date contract and no expiry is enforced. Finding F5 in [findings-and-fixes.md](findings-and-fixes.md).
