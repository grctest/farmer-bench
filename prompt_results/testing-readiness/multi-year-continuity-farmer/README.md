# Multi-year continuity farmer (2-3 year horizon) - testing-readiness record

Prompt: `prompts/testing_prompts/05-multi-year-continuity-farmer.md` (file 5 of 15).

## Scenario

- Fixed seed `1`; re-run against the current refactored tree.
- Multi-year horizon: `runScriptedFarmYears(seed, years)` / `farmbench run --years N` (`src/farmbench/runner/scripted.ts#runScriptedFarmYears`, `src/farmbench/runner/scripted-day-loop.ts#runScriptedFarmYearDays`).
- Across the boundary: cover crop, stored grain, perennial block, certification, lease, deferred upkeep.
- No full 2-year scored run was executed: the brief forbids full multi-year scored runs unless the prompt cannot be answered otherwise, and the tree documents the realism grid year as impractically slow. Instead a targeted year-boundary probe was executed against the real engine (`createRun` + the day-365 evening/night ticks, then a full day-1 Night close in year 2), and every remaining claim is source-verified.
- Evidence labels: `runtime-probed`, `source-verified (file:line)`, `committed-artifact`, `historical`.

## Documents

| Document | Covers |
|---|---|
| [clock-and-rollover.md](clock-and-rollover.md) | `absoluteRunDay`, `clockAtTick`, tick rollover, climate/weather year addressing |
| [stored-assets-and-perennials.md](stored-assets-and-perennials.md) | stored crop quality, perennial bearing/horizon, work-order carry-over |
| [leases-debt-stewardship-persistence.md](leases-debt-stewardship-persistence.md) | leases, upkeep debt, property tax, certification/programs, stewardship, persistence and retention |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | what was run, what was only read, commands |

## Overall verdict

**Technically: mostly guarded, with one real year-boundary defect.** The clock, absolute-day arithmetic, stored-quality aging, certification/program ordinals, lease term stamping, property tax and work-order pause aging all carry the year across correctly. The deferred-upkeep debt clock does not: it is stored as a day-of-year (bounded 1..365 by the invariant hub) and consumed as a day-of-year, so an item deferred before the boundary restarts its time-weighted accrual at day 1 (runtime-probed). Two further continuity gaps are advisory: the perennial payback/horizon view is hard-wired to one crop year, and base weather is a pure function of day-of-year, so year 2 repeats year 1's base draws except for regime shifts.

**Economically: not settled here.** A 2-3 year farm run is unprofitable by the committed reference evidence for one year already (all three scripted reference seeds are negative), and multi-year NAV cannot be claimed from source review. The upkeep defect biases multi-year NAV *upward* (under-charged deferred debt and haircut), so a multi-year result should not be compared with a one-year result until it is fixed.
