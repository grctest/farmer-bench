# Verification — cherry orchard block

## What was read (source-first, this session)

- Prompt in full: `prompts/plan-prompt/perennial-04-cherry-orchard.md`.
- All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**`
  and `lat.md/.cache/**`), with emphasis on `crops.md`, `land-water.md`,
  `crop-operations.md`, `marketing-channels.md`, `events-markets.md`,
  `finance.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- Root `README.md` and `CHANGELOG.md` (perennial/product-decision entries).
- Source: `engine/perennial-blocks.ts` (all 1,785 lines),
  `tools/registry/perennial-blocks.ts` (all 707 lines),
  `catalog/schemas.ts#CROP_IDS`, `tools/registry.ts#TOOL_REGISTRY`,
  `#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas`,
  `#availableToolsForState`, `#REQUIRED_TOOL_ARGS`,
  `tools/registry-types.ts#ToolInvocationContext`,
  `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`,
  `engine/agronomy.ts:1845`, `engine/scoring.ts#computeNav` /
  `#structureNavBasisCents` / `#structureWriteDownCents`,
  `engine/finance/structure-wear-night.ts#structuresWearNight`,
  `engine/machinery.ts#applyStructureConditionWrite`,
  `engine/lender.ts#lienSaleGuard`, `engine/markets.ts#sellSpotLot` /
  `#spotQuoteForLot`, `engine/market-sale-paths.ts#bushelOnlyLotBlock`,
  `engine/crop-completion.ts#applyPlantCompletion`,
  `tools/registry/field-work.ts:309`,
  `engine/observe-alerts.ts#perennialBlockAlerts` / `#perennialPaybackAlerts`
  / field view at 3904, `engine/observe-views.ts:5049`,
  `tools/registry/observability.ts:578-586` / `1985`,
  `engine/state/invariants-extra.ts:530-546`,
  `runner/dispatcher.ts:1537-1547`.
- Prior report in the target folder was read as a historical lead only; its
  stage summaries were not used to establish current status.

## Configuration recorded

- Seed `1` (declared persona seed; no probe executed).
- Ruleset `realism_v1`; canonical `standard` opening; 365-day / 4-phase clock;
  `PERENNIAL_RUN_HORIZON_YEARS = 1`.

## Explicitly not done

- No `bun test`, `npm test`, check chain, CI or harness command.
- No live model provider / LLM API call.
- No fixed-seed public-dispatcher probe (not authorized): runtime behavior was
  **not re-probed**. Every claim below is **source-verified**,
  **committed-artifact** or **historical**; none is **runtime-probed**.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Claim labels

- Five-year bearing impossibility (PC-01): **source-verified** arithmetic —
  within one run `clock.yearIndex − establishedYearIndex + 1 ≤ 1`, and the
  gate requires `≥ 5`; no runtime success is claimed.
- NAV/removal basis split (PC-02): **source-verified** from current code paths
  (`structuresWearNight` stamps `fullResaleValueCents`; `computeNav` reads it;
  `removeBlock` credits `resaleValueCents`).
- Work-order occupancy gap (PC-03): **source-verified** from the absence of a
  block check in `establishBlock` and `applyPlantCompletion`; reachability of
  the exact dispatcher sequence was not runtime-probed.
- Schema required-argument drift (PC-04): **source-verified** from the tool
  definitions and `REQUIRED_TOOL_ARGS`.
- RESOLVED items: **source-verified** in current source; prior-report wording
  is **historical**.
- Dated remediation claims in `CHANGELOG.md` are **committed-artifact**.

## Result

- Overall **Partially functional**; technical support is partial (harvest/sale
  unreachable in-horizon, NAV/resale split, occupancy guard gap), economic
  viability **not established**, and stage 12 is **not verifiable** without a
  runtime probe. Findings: High 2, Medium 1, Low 1, Critical 0.
