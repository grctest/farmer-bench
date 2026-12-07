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
