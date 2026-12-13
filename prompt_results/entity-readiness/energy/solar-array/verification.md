# Verification - solar array

## Batch rules observed

- Workspace: only `/workspace/farmer-bench` was read and only `prompt_results/entity-readiness/energy/solar-array/` was written (plus the batch `completed.log`).
- No permission request, no interactive input.
- No test suite, no check chain, no `lat check`, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed** everywhere.
- Source, tests, catalogs, configuration and `lat.md/` were not modified.
- The target folder's older run was removed and replaced by this fresh audit.
- No EIO was encountered on the paths read, so no path was skipped for the mount limitation.

## What was read (evidence sources)

- `lat.md/enterprise-economics.md`, `weather.md`, `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`; root `CHANGELOG.md`.
- Source: `src/farmbench/engine/diversified-enterprises.ts`, `power-system.ts`, `weather.ts`, `calibrated-weather.ts`, `agronomy.ts`, `scoring.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `state/field-state.ts`, `land-enterprises.ts`, `machinery.ts`, `infrastructure-assets.ts`, `finance/structure-wear-night.ts`, `profit-opportunities.ts`, `tools/registry/diversification.ts`, `tools/registry/operations.ts`, `tools/registry/structures.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`.
- Committed tests read as artifacts only: `tests/unit/engine/enh-energy-lifecycle.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`, `tests/unit/runner/enh-ignored-args-policy.test.ts`.
- Committed manifest `docs/reference/tools/markets-43.json` read as a dated artifact (it predates the provider-schema narrowing and is not treated as current).

## Prompt statement vs current source (drift notes, not source defects)

| Prompt statement | Current source |
|---|---|
| `src/farmbench/engine/observe-views.ts#solarMjToday` as a symbol path | `solarMjToday` is an object property of the field observation projection (`observe-views.ts:3043`), typed at `observe.ts:1115`; no such exported symbol exists. |
| `ENERGY_REVENUE_CENTS_PER_KWH = POWER_BUY_CENTS_PER_KWH = 8` | `ENERGY_REVENUE_CENTS_PER_KWH` does not exist. The price is `catalogPowerPrices().buyCentsPerKwh`, default `POWER_BUY_CENTS_PER_KWH = 8` (`power-system.ts:59`, `:68-86`). |
| The floor share / price are "private constants" | `ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_GRID_EXPORT_SHARE` and the price constants are exported from the engine. |
| "The optional power-continuity NAV bucket is documented as neutral with no producer" | A producer exists but is opt-in: `applyPowerAvailabilityBucket` writes `availabilityFactor` only when `runConfig.enablePowerAvailabilityBucket` is set (`power-system.ts:219-232`; `scoring.ts#ENVIRONMENTAL_QUALITY_PRODUCERS`). Default runs stay neutral. It was not credited to solar. |
| `CLEAR_SKY_SOLAR_MEAN_MJ` shared with weather | It is privately duplicated (`weather.ts:354`, `diversified-enterprises.ts:804`), see EN-SOL-09. |

## Evidence classes used

- **source-verified:** everything in the stage docs (read from current source).
- **committed-artifact:** the test files and the reference manifest, cited only as dated evidence.
- **runtime-probed:** none.
- **historical:** prior-run finding ids are mentioned only to mark resolved items; no status is taken from them.

## Stage verification

| Stage | Verdict | Basis |
|---|---|---|
| 1 Identity and economics | Fully functional | catalog tables, registry entries, status payload |
| 2 Field conversion and structure | Partially functional | guards, postings, once keys, occupancy/staging gaps |
| 3 Generation physics | Fully functional | one generation authority, integer units, caller-proof |
| 4 Weather dependence | Fully functional | one regime-aware resolver, anchor, seed authority |
| 5 Contract settlement | Partially functional | once keys and floor verified; ownership window and deadline gap |
| 6 Export meter and power | Fully functional | share/price/posting/grid/lien verified |
| 7 NAV, decommission and resale | Partially functional | NAV/payable once; capacity factor and occupancy gaps |
| 8 Observation and alerts | Partially functional | fields disclosed; deadline/standing alerts missing; dead disjunct |
| 9 Failure modes and recovery | Partially functional | all refusals specific and non-destructive; occupancy "failures" absent by design |
| 10 Profit, invariants and repeatability | Partially functional | arithmetic reconciles; no seed run; repeat-year invariants reasoned |

## Limitations

- No executed run: no claim about dispatcher success, realized seed weather, or actual NAV/cash is made. The arithmetic uses the Ames anchor mean and is labelled as arithmetic.
- The provider schema for the schema-less energy tools is derived from `registry.ts` logic (`mutationToolArgKeys`, `fallbackArgKeysFor`); the committed `markets-43.json` is stale, so exact key lists are stated as derived, not observed.
- Field-size bounds were checked from `parcels.json` (largest opening parcel 240 acres); the invariant's 10,000 kW meter cap is not reachable from the shipped opening at 12 kW/acre.
