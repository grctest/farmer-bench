# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No bun test, check chain, model provider or lat CLI was run.

## What was verified

- `scoreEventResponse` is returned as advisory data only and does not write state (`src/farmbench/tools/registry/emergency-response.ts:72-92`; `src/farmbench/engine/events.ts:1376-1393`).
- `creditStandalonePowerSurplus` has no posting caller; `settlePowerExport` reads `exportMeterKwh` (`src/farmbench/engine/power-system.ts:566-640`); real export enters the meter at `src/farmbench/engine/diversified-enterprises.ts:906-909`.
- `survivorsAfterDays` is wrapped by `cohortSurvivorProjection` with `advisoryOnly: true` (`src/farmbench/engine/calibrated-livestock.ts:175-192`).
- `selectMatings` and `projectHerdStructure` are pure; the tools are read-only (`src/farmbench/engine/livestock-genetics.ts:298-356`, `:390`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:977-1003`).
- `get_grid_status` is `readOnly: true` (`src/farmbench/tools/registry/grid.ts:142`).
- `sprayDepositCell` is called by the live grid tick and mutates layers (`src/farmbench/engine/spatial/grid-tick.ts:785-794`), contradicting `lat.md/spatial-internals.md#Cell kernels`.
- Proxy persona lanes inject `valueCents` and run only `end_phase` (`src/farmbench/validity/persona-lanes.ts:139-170`); proxy flags appear in `docs/reference/scripted-year-baseline.json` (~1437-1497).

## What was not verified

- No counterfactual sweep executed, so the proxy-lane delta is inferred from the transform, not measured.
- No grid-enabled run, so the spray kernel's downstream yield effect is traced by reads, not observed.
- `scoreFarmRun` NAV exclusion of the proxy lanes was not re-executed; the lanes are validity evidence, not farm state.

## Queries used

- `scoreEventResponse|creditStandalonePowerSurplus|survivorsAfterDays|projectHerdStructure|selectMatings|sprayDepositCell` under `src/farmbench`.
- `standalonePowerSurplusKwh|creditPowerExportMeter|powerExportQuoteCents|settlePowerExport` under `src/farmbench`.
- `proxy|persona|nav|profit` in `docs/reference`.
- `proxy|persona|NAV|advisory` in `lat.md`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Event score advisory | source-verified | `src/farmbench/tools/registry/emergency-response.ts:72-92` |
| Power surplus helper uncalled | source-verified | `src/farmbench/engine/power-system.ts:566-572` |
| Survivors advisory | source-verified | `src/farmbench/engine/calibrated-livestock.ts:175-192` |
| Genetics helpers pure | source-verified | `src/farmbench/engine/livestock-genetics.ts:298-356` |
| Grid status read-only | source-verified | `src/farmbench/tools/registry/grid.ts:142` |
| Spray kernel live | source-verified | `src/farmbench/engine/spatial/grid-tick.ts:785-794` |
| Proxy lane injects value | source-verified | `src/farmbench/validity/persona-lanes.ts:139-170` |
| Proxy lanes committed | committed-artifact | `docs/reference/scripted-year-baseline.json` |

## Enhancement pass

- Re-verified: `grid-tick.ts:785-806` (the spray kernel is live and feeds
  `physicalQuality`); `reserved-kernels.ts:102-114`; `kernels.ts:201`;
  `persona-lanes.ts:40-41`, `:139-170`, `:196-223`; `operations.ts:880-887`;
  `power-system.ts:584-587`, `:620-621`; `grid.ts:142`; `events.ts:1376-1393`.
- Committed-artifact: `docs/reference/scripted-year-baseline.json:1437-1497`
  was re-read directly (grep cannot traverse the long-line JSON) and still
  carries `proxy: true` entries.
- Re-graded: F-M1 Medium -> Low (stale internal doc; the live code path is
  intended settlement).
- Could not re-verify: proxy-lane NAV deltas at runtime (no counterfactual
  sweep), the downstream yield effect of the spray kernel (no grid-enabled
  run), and `scoreFarmRun` proxy-lane exclusion (not re-executed).
- Queries: direct reads of `lat.md/spatial-internals.md`,
  `engine/spatial/grid-tick.ts`, `engine/spatial/kernels.ts`,
  `engine/spatial/reserved-kernels.ts`, `validity/persona-lanes.ts`,
  `tools/registry/operations.ts`, `engine/power-system.ts`,
  `tools/registry/grid.ts`, `engine/events.ts`,
  `docs/reference/scripted-year-baseline.json`.
- Evidence classes: source-verified plus committed-artifact; no runtime probe.
  Counts: confirmed 3, corrected 1, invalidated 0, new 0.
