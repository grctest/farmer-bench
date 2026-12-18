# Verification — peach orchard block

## Prompt executed

`prompts/plan-prompt/perennial-03-peach-orchard.md` read in full and executed section by
section. Deliverables written only to
`prompt_results/entity-readiness/perennial/peach-orchard/`.

## Read (design intent)

- All non-test Markdown directly under `lat.md/` (exclude `lat.md/tests/**`,
  `lat.md/.cache/**`), with focus on `crops.md`, `land-water.md`, `crop-operations.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`, `scoring.md`, `invariants.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`; plus root
  `README.md` and `CHANGELOG.md`. Design docs were treated as intent, not status evidence.
- `plans/` and `deferred/` were not used to establish status.

## Read (current source — reality)

- `src/farmbench/engine/perennial-blocks.ts` (full, 1–1785).
- `src/farmbench/tools/registry/perennial-blocks.ts` (full, 1–707).
- `src/farmbench/catalog/schemas.ts#c` (44–99).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState/#exportToolSchemas/#REQUIRED_TOOL_ARGS`.
- `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES/#normalizeToolArgKeys`.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- `src/farmbench/engine/agronomy.ts` (perennial call sites: 1368–1375, 1820–1849, 2082–2088).
- `src/farmbench/engine/scoring.ts` (structure valuation 420–534, 569–577, 775–814, 886–965).
- `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`.
- `src/farmbench/engine/finance/structure-wear-night.ts` (full).
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`.
- `src/farmbench/engine/lender.ts#lienSaleGuard/#lienSaleStatusForLot`.
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts` (perennial
  fan-in and block view).
- `src/farmbench/engine/state/invariants-extra.ts:530–546`.
- `src/farmbench/engine/markets.ts#marketPrice/#spotQuoteForLot/#sellSpotLot`;
  `src/farmbench/tools/registry/market-channels.ts` (refused-fruit/lien paths);
  `src/farmbench/tools/registry/structures.ts#structureInUse`.
- Prior report in this folder and `prompt_results/consequences/crops/20-peach-orchard/`
  were read as **historical leads only**; no current status was inherited from them.

## Configuration recorded

Seed `1` (declared, not probed), ruleset `realism_v1`, canonical `standard` opening,
365-day horizon / 1 crop year. No live provider or LLM API invoked.

## Not done

- No `bun test`, `npm test`, check chain, CI or harness run (operator prohibition).
- No fixed-seed dispatcher probe (no explicit operator authorization). Runtime behavior
  was **not re-probed**; no `runtime-probed` evidence is claimed.
- No source, test, catalog, config or `lat.md/` file modified.

## Summary of verification

- 12 stage documents, each with a gate matrix and the full tool→handler→engine→scheduler/
  Night→observation→ledger/NAV→invariants trace.
- Findings: High 1, Medium 1, Low 2, Critical 0.
- Overall: **Partially functional**. Technical support is source-verified for the full
  block lifecycle; economic viability is not established (source arithmetic:
  750,000¢/ac gross realizable at bearing vs 1,500,000¢/ac establishment).
- Evidence classes used: `source-verified` (current code), `committed-artifact` (docs),
  `historical` (prior reports), `source-derived` (arithmetic/impossibility). No
  `runtime-probed` claims.
