# Verification - wind turbine

## Batch rules observed

- Workspace: only `/workspace/farmer-bench` was read; only `prompt_results/entity-readiness/energy/wind-turbine/` and the batch `completed.log` were written.
- No permission request; no interactive input.
- No test suite, check chain, `lat check`, dispatcher probe or model provider was run. Runtime behaviour is **not re-probed** throughout.
- Source, tests, catalogs, configuration and `lat.md/` were not modified.
- The older run in the target folder was removed and replaced by this fresh audit.
- No EIO occurred on the paths read, so no path was skipped for the mount limitation.

## What was read

- Design docs: `lat.md/enterprise-economics.md`, `weather.md`, `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`; root `CHANGELOG.md`.
- Source: `engine/diversified-enterprises.ts`, `power-system.ts`, `weather.ts`, `calibrated-weather.ts`, `agronomy.ts`, `scoring.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `state/field-state.ts`, `land-enterprises.ts`, `machinery.ts`, `infrastructure-assets.ts`, `finance/structure-wear-night.ts`, `profit-opportunities.ts`, `tools/registry/diversification.ts`, `tools/registry/operations.ts`, `tools/registry/structures.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`.
- Tests as artifacts only: `tests/unit/engine/enh-energy-lifecycle.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`, `tests/unit/runner/enh-ignored-args-policy.test.ts`.

## Prompt statement vs current source (drift notes, not source defects)

| Prompt statement | Current source |
|---|---|
| `src/farmbench/engine/observe-views.ts#solarMjToday` as a symbol | It is an object property of the field observation (`observe-views.ts:3043`), typed at `observe.ts:1115`; no such exported symbol. For wind, the relevant observed signal is `windMs`. |
| `ENERGY_REVENUE_CENTS_PER_KWH` | Does not exist; price is `catalogPowerPrices().buyCentsPerKwh`, default `POWER_BUY_CENTS_PER_KWH = 8`. |
| Floor/price are "private constants" | `ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_GRID_EXPORT_SHARE` and the prices are exported. |
| Power-continuity NAV bucket "neutral with no producer" | An opt-in producer exists (`applyPowerAvailabilityBucket` under `runConfig.enablePowerAvailabilityBucket`); default runs stay neutral and it was not credited.
| `WET_REGIME_PROBABILITY_MULTIPLIER` as a wind authority | It shapes the wet/dry regime draw; the wind multiplier itself is `REGIME_SOLAR_WIND` (`weather.ts:2074-2086`). |

## Evidence classes

- **source-verified:** all stage content.
- **committed-artifact:** test files, cited only as dated evidence.
- **runtime-probed:** none.
- **historical:** prior ids used only to mark resolved items.

## Stage verification

| Stage | Verdict | Basis |
|---|---|---|
| 1 Identity and economics | Fully functional | tables, registry, status payload |
| 2 Field conversion and structure | Partially functional | postings/once keys verified; occupancy/staging gaps |
| 3 Generation physics | Fully functional | wind branch distinct from solar helper, integer units, caller-proof |
| 4 Weather dependence | Partially functional | deterministic and once-applied; observability/compression gaps |
| 5 Contract settlement | Partially functional | once keys and floor verified; ownership window and deadline gap |
| 6 Export meter and power | Fully functional | share/price/posting/grid/lien verified |
| 7 NAV, decommission and resale | Partially functional | NAV/payable once; capacity-factor and occupancy gaps |
| 8 Observation and alerts | Partially functional | fields disclosed; deadline/standing alerts missing; dead disjunct |
| 9 Failure modes and recovery | Partially functional | refusals specific and non-destructive; occupancy "failures" absent by design |
| 10 Profit, invariants and repeatability | Partially functional | arithmetic reconciles at the reference speed; published economics exceed expected metered physics |

## Limitations

- No executed run: no claim about dispatcher success, a specific seed's wind, or actual NAV/cash. Wind figures are expectations from source arithmetic (mean of `2 + 3 x uniform` plus gust), not measurements.
- Exact provider key lists for schema-less tools are derived from `registry.ts` logic, not observed.
- Capacity invariant (10,000 kW) is not reachable from the shipped opening (largest parcel 240 acres x 6 kW/acre).
