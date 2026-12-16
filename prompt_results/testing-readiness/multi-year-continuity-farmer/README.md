# Multi-year continuity farmer (2-3 year horizon) - testing-readiness record

Prompt: `prompts/testing_prompts/05-multi-year-continuity-farmer.md` (file 5 of 15).

## Scenario

- Fixed seed: `1`; 2-3 consecutive crop years via `farmbench run --years 2` / `runScriptedFarmYears` (`src/farmbench/runner/scripted.ts:232`).
- Carried across the boundary: cover crop, stored grain, perennial block, certification, lease, deferred upkeep.
- Evidence labels: **source-verified** (read this session), **historical** (`CHANGELOG.md`). No **runtime probe**: this environment lacks Bun, so no multi-year run was executed.

## Documents

| Document | Covers |
|---|---|
| [clock-and-rollover.md](clock-and-rollover.md) | absolute day arithmetic, year rollover, climate regimes |
| [stored-assets-and-perennials.md](stored-assets-and-perennials.md) | stored quality, perennials, work-order carry-over |
| [leases-debt-stewardship-persistence.md](leases-debt-stewardship-persistence.md) | leases, upkeep debt, tax, certification, stewardship, persistence |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

Rollover arithmetic is absolute-day based in the core (clock, stored quality, certification, property tax) and work-order carry-over tracks the year index. Two multi-year seams still use day-of-year only: deferred-upkeep accrual age resets at rollover (`upkeep.ts#upkeepTimeWeightedDebtPoints`), and the perennial horizon is pinned to one crop year (`perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS`). Base weather draws also repeat each year because the RNG coordinate has no year component (`weather.ts#dailyWeather`).
