# Findings and fixes — multi-year continuity farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md change applied by this audit.

## Open findings

### F-1 — MEDIUM — `weatherYear` is single-year and unused; the year-aware seam is `weatherForRunDay` (`S`,`R`)

Prompt cites `engine/weather.ts#weatherYear` as the year-continuity seam. `weatherYear(seed)` (`weather.ts:1386-1392`) loops day 1..365 and takes **no yearIndex**; a full-tree scan found no call sites except public re-exports (`public/engine.ts:907`, `public/engine-production.ts:98`). Runtime probe (`R`): `weatherYear('1').length === 365`, while `climateRegimeForYear('1',0)` and `('1',1)` differ. Active year-aware weather is `weatherForRunDay(input{yearIndex,day,climate,…})` at `weather.ts:1586-1611`, which applies `climateRegimeForYear`. An auditor calling `weatherYear` per year would regenerate the same path and miss regime continuity. No engine defect — citation drift (and the prior audit's suggested `weatherForDay` name was also stale).
**Fix:** correct the prompt/docs to cite `weatherForRunDay` and `climateRegimeForYear`; optionally extend `weatherYear(seed, yearIndex, catalog)` to delegate to `weatherForRunDay` and use it in `createRun`. Add a test that day 366 has a distinct regime-driven draw.

### F-2 — LOW — mixed day-ordinal conventions across year-aware modules (`S`,`R`)

`core/calendar.ts:94-101` — `absoluteRunDay = yearIndex*DAYS_PER_CROP_YEAR + day - 1` (zero-based). `engine/crop-quality.ts:1010` — `yearIndex*365 + day` (one-based). `engine/certifications.ts:64` uses a local one-based ordinal and `:143` hard-codes `365`. The canonical `cropDayOrdinal` lives in `water-rights.ts:1379` (one-based), not `core/calendar.ts`. Runtime probe (`R`): `absoluteRunDay(1,1)=365` vs `cropDayOrdinal(1,1)=366`. Values agree internally today, but a horizon change or cross-module comparison can shift shelf-life/certification boundaries by one day at a year edge.
**Fix:** export one `cropDayOrdinal(yearIndex, day)` from `core/calendar.ts`, use it in `crop-quality.ts`, `certifications.ts` and `water-rights.ts`/`water-operations.ts`, and assert `cropDayOrdinal === absoluteRunDay + 1` in a test.

### F-3 — INFO — no 2–3 year runtime verification (`R` partial)

The scripted morning-day boundary assertion (`scripted.ts:424-433`) and pure-function ordinals were probed (`R`), but `runScriptedFarmYears(seed, 2)` with a paused order, stored grain, perennial block and certification was not executed (no `bun`).
**Fix:** run the seeded multi-year scenario and assert the boundary invariant plus archive hash validity.

## Now-fixed (prior findings resolved in current source)

- **Scripted year-boundary assertion present** — `scripted.ts:424-433` throws on lost morning day boundary; prior concern about silent reset is resolved at the driver level.
- **`lat check` runnable** — passes via node (`R`).
