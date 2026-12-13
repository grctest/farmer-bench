# Verification - biogas digester

## Batch rules observed

- Only `/workspace/farmer-bench` was read; only the target folder and `_rerun/completed.log` were written.
- No permission request; no interactive input.
- No test suite, check chain, `lat check`, dispatcher probe or model provider was run. Runtime behaviour is **not re-probed**.
- Source, tests, catalogs, configuration and `lat.md/` were not modified.
- The older run in the target was replaced by this fresh audit.
- No EIO occurred on the paths read.

## What was read

- Design docs: `lat.md/enterprise-economics.md`, `weather.md`, `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`; `CHANGELOG.md`.
- Source: `engine/diversified-enterprises.ts`, `power-system.ts`, `weather.ts`, `calibrated-weather.ts`, `scoring.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `state/invariants-extra.ts`, `soil-amendments.ts`, `manure-storage.ts`, `tools/registry/diversification.ts`, `tools/registry/operations.ts`, `tools/registry/structures.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`.
- Tests as artifacts only: `tests/unit/engine/enh-energy-lifecycle.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`.

## Prompt statement vs current source (drift notes, not source defects)

| Prompt statement | Current source |
|---|---|
| `src/farmbench/engine/observe-views.ts#solarMjToday` as a symbol | Object property of the field observation (`observe-views.ts:3043`), typed at `observe.ts:1115`; no exported symbol. |
| "the internal floor/price are private constants" (shared boilerplate) | `ENERGY_CONTRACTED_FLOOR_SHARE` and the power prices are exported. |
| Power-continuity NAV bucket "neutral with no producer" | An opt-in producer exists (`applyPowerAvailabilityBucket`); default runs stay neutral and it was not credited to the digester. |
| `DIGESTATE_HANDLING_COST_CENTS_PER_KG` newly exported | Present at `diversified-enterprises.ts:294` and used in settlement. |

## Evidence classes

- **source-verified:** all stage content.
- **committed-artifact:** test files, cited only as dated evidence.
- **runtime-probed:** none.
- **historical:** prior ids used only to mark resolved items.

## Stage verification

| Stage | Verdict | Basis |
|---|---|---|
| 1 Identity and profile | Fully functional | constants used, state-derived status |
| 2 Build and head-count gate | Partially functional | gates and once postings verified; NAV quote and ongoing feedstock gaps |
| 3 Flat revenue and settlement | Partially functional | once-per-year verified; flat-after-herd, report, ledger gaps |
| 4 Digestate byproduct | Partially functional | real lot and soil mutation; missing manure gates |
| 5 NAV and decommission | Partially functional | priced once and discharged once; advertised delta wrong |
| 6 Observation and alerts | Partially functional | status complete; observation slice dead; no deadline alert |
| 7 Failure modes and recovery | Fully functional | every enumerated refusal specific and non-destructive |
| 8 Profit, invariants and repeatability | Partially functional | arithmetic reconciles; repeat-year persistence reasoned; economics not established |

## Limitations

- No executed run: no claim about dispatcher success, actual NAV/cash, or a specific seed's digestate. All figures are arithmetic on source constants.
- Provider key lists for schema-less tools are derived from `registry.ts` logic, not observed.
- The digestate gate comparison is a source-reading claim: `applyFinishedCompost` calls `applySoilAmendment` + `manureSetbackCheck` + winter assessment; `applyDigestate` calls `applyNutrients` only.
