# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; persona sweep seeds are `'1'..'4'`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No test suite, check chain, dispatcher probe, model provider or lat CLI was run. Evidence is source + committed artifacts only.

## What was verified

- `scoreEventResponse` is pure and its only live caller attaches the number to `respond_to_incident` data (`src/farmbench/engine/events.ts:1385-1405`; `src/farmbench/tools/registry/emergency-response.ts:72-93`).
- `creditStandalonePowerSurplus` has no engine/tool caller; only the authority map and an advisory message reference it (`src/farmbench/engine/power-system.ts:587-593`; `src/farmbench/validity/authority-map.ts:61-68`).
- `settlePowerExport` reads only `exportMeterKwh` under a once-key (`src/farmbench/engine/power-system.ts:634-740`).
- `survivorsAfterDays`, `projectHerdStructure` and `selectMatings` are pure and used only by status/projection reads (`src/farmbench/engine/calibrated-livestock.ts:163-190`; `src/farmbench/engine/livestock-genetics.ts:298-360`, `:390-440`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:956`, `:999-1027`).
- `get_grid_status` is `readOnly: true` (`src/farmbench/tools/registry/grid.ts:134-143`), and the sale redirect only routes to other sale tools (`src/farmbench/tools/registry/market-sale-redirect.ts:24-70`; `src/farmbench/tools/registry/markets.ts:967-978`).
- `sprayDepositCell` is called by the live grid tick (`src/farmbench/engine/spatial/grid-tick.ts:858-876`), contradicting `lat.md/spatial-internals.md#Cell kernels`.
- `personaLotLane` seeds `CF-PERSONA-LOT` from arm values with only `end_phase` steps (`src/farmbench/validity/persona-lanes.ts:139-170`), and committed proxy baseline rows carry nonzero deltas (`docs/reference/scripted-year-baseline.json:1437-1497`).

## What was not verified

- No dispatcher run, so tool success paths are inferred from handler code, not executed.
- No harness run to reproduce a persona-lane delta.
- No invariant sweep executed.

## Queries used (rg/grep equivalents)

- `scoreEventResponse|creditStandalonePowerSurplus|survivorsAfterDays|projectHerdStructure|selectMatings|sprayDepositCell` under `src/`.
- `standalonePowerSurplusKwh|meteredKwh|settlePowerExport` under `src/farmbench`.
- `get_grid_status` under `src/farmbench`.
- `cropSaleRedirectFor|saleRedirect` under `src/farmbench`.
- `personaLotLane|proxy: true|PERSONA_LANE_HORIZON_DAYS` under `src/farmbench` and `docs/reference/scripted-year-baseline.json`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Event response score is data-only | source-verified | `src/farmbench/tools/registry/emergency-response.ts:72-93` |
| Power surplus helper has no settlement caller | source-verified | `src/farmbench/engine/power-system.ts:587-593` |
| Export settlement reads the meter only | source-verified | `src/farmbench/engine/power-system.ts:634-740` |
| Projections are pure | source-verified | `src/farmbench/engine/livestock-genetics.ts:390-440` |
| Grid summary is read-only | source-verified | `src/farmbench/tools/registry/grid.ts:134-143` |
| Spray kernel is called by the grid tick | source-verified | `src/farmbench/engine/spatial/grid-tick.ts:858-876` |
| Proxy lane delta is seeded, not priced | source-verified + committed-artifact | `src/farmbench/validity/persona-lanes.ts:139-170`; `docs/reference/scripted-year-baseline.json:1437-1497` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact used for F-M1; historical none.
