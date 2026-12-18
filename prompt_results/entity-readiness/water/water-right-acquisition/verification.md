# Verification and limits — water-right acquisition

## Method

Source-first audit of the current codebase. Design intent read from all non-test `lat.md/*.md` docs plus root `README.md` and `CHANGELOG.md`, with `lat.md/land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` as the implementation map. Current reality re-derived from `TOOL_REGISTRY` → provider schema/availability → dispatcher validation/normalization → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for live callers.

The prior report in this folder was used only as a historical lead; all findings were re-derived from current source.

## Files / symbols inspected

- Catalog: `src/farmbench/catalog/water.ts` (`selectWaterSource`, `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceCostCents`, `waterSourceDailyCapacityLpm`), `catalog/data/water/water.json`, `catalog/data/parcels.json`.
- Engine: `engine/water-rights.ts` (all 107 exported symbols inspected across the full 2,257 lines; acquisition, defaults, feasibility, volume/energy/stage, hazards, setbacks, caller-input handling, settlement, budget view), `engine/water-operations.ts`, `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`, `engine/tile-drainage.ts`, `engine/community.ts#waterSetbackGate`, `engine/agronomy-field-weather.ts`, `engine/soil.ts#waterStress`, `engine/yield.ts#waterStressFactor`, `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts#fieldDecisionProjection`/`#WATER_REJECTION_SENTENCES`, `engine/ledger.ts#postLedgerEntry`, `engine/state/invariants-sensing-marketing-water.ts#assertWater`, `engine/tick.ts#runTick`, `engine/scenario.ts#buildStartingState`, `engine/agronomy.ts`, `engine/crop-completion.ts`, `engine/labor-system.ts`.
- Tools/plumbing: `tools/registry/water.ts#waterToolEntries`, `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `tools/registry/field-work.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/infrastructure.ts`, `tools/registry/water-operations.ts`, `tools/registry/observability.ts`, `tools/registry/community.ts`, `tools/registry-work-orders.ts`, `tools/registry.ts` (`TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `READ_ARG_ALLOWLIST`, `REQUIRED_TOOL_ARGS`), `tools/registry-types.ts#TOOL_ARG_ALIASES`, `runner/tool-validation.ts#validateToolArgs`.

## Not run

- No `bun test`, check chain, CI check or test harness of any kind (operator prohibition).
- No dispatcher fixed-seed probe (no operator authorization). **Runtime behavior was not re-probed.**
- No live model provider / LLM API call.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only the 14 report files in `prompt_results/entity-readiness/water/water-right-acquisition/` were written/overwritten.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All 12 stage verdicts, traces, matrices and findings WRA-1..WRA-6 |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prior report findings (WATER-A..D) and prompt caveats WRA-01..03 / WF-01/WF-02 / RESOLVED-5/6 (cross-checked, never used as current-status proof) |

## Persona record

Seed `3`, default ruleset, `standard` opening scenario (`F-001`, `home_place_40`, 40 acres, `home_yard`), 365-day horizon. Recorded for reproducibility only; no runtime evidence was produced from it.

## Confidence and verdict

- Overall: **Partially functional**; technical support **Partially functional**; economic viability **Not verifiable**.
- High confidence in WRA-1 (the lazy-default bypass is unconditional on the opening parcel), WRA-2 and WRA-3 (both are direct argument/order-of-write defects visible in source).
- Medium confidence in WRA-4/WRA-5/WRA-6 (localized observability/schema/catalog gaps).
- A source-only audit can establish defects and impossibilities but cannot claim dispatcher runtime success; no such claim is made here.
