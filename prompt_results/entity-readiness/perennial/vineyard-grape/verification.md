# Verification — `grape` vineyard block

## Read in this session (source-first)

- Prompt in full: `prompts/plan-prompt/perennial-02-vineyard-grape.md`.
- All focused `lat.md/*.md` docs (non-test): `crops.md`, `land-water.md`,
  `crop-operations.md`, `marketing-channels.md`, `events-markets.md`,
  `finance.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`,
  `tool-domains.md`, plus root `README.md` and `CHANGELOG.md`; a repository-wide
  grep for `grape|perennial|vineyard|orchard|FRUIT|blockStructure|biennial`
  across `lat.md/` covered the remaining non-test docs. Nothing under
  `lat.md/tests/**` or `lat.md/.cache/**` was read as current-status evidence.
- Source read directly:
  `engine/perennial-blocks.ts` (all 1,785 lines),
  `tools/registry/perennial-blocks.ts` (all 707 lines),
  `catalog/schemas.ts#CROP_IDS`,
  `tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState/REQUIRED_TOOL_ARGS`,
  `tools/input-schema-fallbacks.ts` (COMMON keys / per-tool keys),
  `tools/registry-types.ts#isToolAvailableInPhase`,
  `engine/agronomy.ts` (perennial factor call site + block-field plant gate),
  `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`
  (block view and alert call sites),
  `engine/state/invariants-extra.ts` and `state/invariants.ts` (hub),
  `engine/lender.ts#lienSaleGuard/lienSaleStatusForLot`,
  `engine/scoring.ts#computeNav/computeDetailedNav/structureNavBasisCents/structureWriteDownCents/assembleNav`,
  `engine/machinery.ts#applyStructureConditionWrite`,
  `engine/weather.ts#FROST_CROP_HARDINESS_C/cropCoefficient`,
  `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/stageForStandGdd`,
  `engine/water-operations.ts#frostHarvestGateForField`, plus the other outlet
  handlers (`community.ts`, `market-channels.ts`, `value-added-processing.ts`,
  `finance-credit.ts`, `field-work.ts`, `observability.ts`).
- Prior report files in the target folder were read as **historical leads only**
  and then overwritten. `core_plans/_work/findings_index.jsonl` was used only to
  recall historical finding IDs, never to establish current status.

## Configuration / persona

- Fixed seed `1` (declared only), ruleset `realism_v1`, canonical `standard`
  opening, horizon 365 days / 1 crop year.

## Not done (explicit)

- No `bun test`, check chain, CI or test harness of any kind (operator-forbidden).
- No fixed-seed dispatcher probe (no explicit operator authorization). Runtime
  behavior was **not re-probed**; all statements about dispatch success are
  withheld.
- No live provider / LLM API invocation.
- No subagents or nested helpers.
- No source, test, catalog, config or `lat.md/` modification. Only the 15 report
  markdown files in `prompt_results/entity-readiness/perennial/vineyard-grape/`
  were written.

## Evidence-class summary

- **source-verified:** every trace, matrix row and finding in this folder, plus
  the arithmetic impossibility below.
- **committed-artifact:** `PERENNIAL_PROFILES`, tool schemas, prior reports and
  reference baselines — evidence of what was committed, not of today's behavior.
- **runtime-probed:** none.
- **historical:** prior finding IDs (P-01…P-04, H-01, M-01…M-05, L-01…L-11) and
  the "age-based salvage" claim.

## Source-derived arithmetic (proof of impossibility, not runtime success)

- `DAYS_PER_CROP_YEAR = 365` → `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`.
- Grape `bearingAgeYears = 3`; `harvestBlock` age = `yearIndex − establishedYearIndex + 1`,
  and refuses when `age < 3`. In a single-year run `yearIndex = establishedYearIndex`,
  so age = 1 and every harvest returns `NOT_BEARING`. No `FRUIT-` lot, sale or
  cash can occur. The engine discloses this via `noMonetizationPath`,
  `paybackBeyondHorizon` and `bearsWithinHorizon = false`.
- Vineyard NAV at establishment (1 ac, `open_center`):
  `perennialBlockValueCents = max(1, round(1 × 2,200,000 × 1)) = 2,200,000¢`,
  posted once to `equipment` and carried as a `PERENNIAL-<field>` structure at
  condition 100. Net NAV equals the structure resale because
  `structures` carries the full basis and `environmentalQuality` carries the
  `resale − full` write-down.

## Result

- **Overall: Partially functional.**
- **Technical support:** the capital/NAV loop is implemented; in-horizon fruit
  monetization for grape is impossible and honestly disclosed. 16 findings:
  Critical 0, High 2, Medium 4, Low 10.
- **Economic viability:** not established; this is a multi-year capital/NAV play
  and no fixed-seed vineyard run was probed.
