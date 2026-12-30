# Verification

Static re-verification on 2026-12-29 against the current `src/`, `lat.md/`,
`README.md` and `CHANGELOG.md` tree. **No runtime probe, test run, check chain or
model provider was executed.**

## Method and evidence classes

| Class | Use in this report |
|---|---|
| source-verified | Current source symbols, control flow, arithmetic, constants and callers |
| committed-artifact | `lat.md/`, `README.md`, `CHANGELOG.md` design intent and historical statements |
| runtime-probed | None — no probe authorized |
| historical | Prior `prompt_results/` audits used only to recover finding IDs/leads |

Trace path followed for every stage:
`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
`invokeTool` → handler → engine mutation → scheduler/Night → observation →
ledger/scoring → `assertStateInvariants`.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | yes | yes | 30 |
| `src/farmbench/engine/perennial-blocks.ts#PerennialCropId` | yes | yes | yes (type) | 12 |
| `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId` | yes | yes | yes | 16 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 24 |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock` | yes | yes | yes | 3 |
| `src/farmbench/engine/perennial-blocks.ts#pruneBlock` | yes | yes | yes | 5 |
| `src/farmbench/engine/perennial-blocks.ts#thinFruit` | yes | yes | yes | 3 |
| `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` | yes | yes | **no** (module-private) | 3 |
| `src/farmbench/engine/perennial-blocks.ts#harvestBlock` | yes | yes | yes | 5 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` | yes | yes | yes | 4 |
| `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY` | yes | yes | yes | 6 |
| `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` | yes | yes | yes | 3 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/perennial-blocks.ts#removeBlock` | yes | yes | yes | 3 |
| `src/farmbench/engine/perennial-blocks.ts#blockStructureId` | yes | yes | yes | 7 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` | yes | yes | yes | 12 |

All prompt-cited symbols resolve. `applyBlockWork` is intentionally
module-private, called from `pruneBlock` and `thinFruit`; it is not exported and
does not need to be.

## Files cited by this audit (all present)

`src/farmbench/engine/perennial-blocks.ts`,
`src/farmbench/tools/registry/perennial-blocks.ts`,
`src/farmbench/engine/agronomy.ts`,
`src/farmbench/engine/observe.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/observe-alerts.ts`,
`src/farmbench/engine/lender.ts`,
`src/farmbench/engine/scoring.ts`,
`src/farmbench/engine/state/invariants-extra.ts`,
`src/farmbench/engine/state/invariants.ts`,
`src/farmbench/engine/finance/structure-wear-night.ts`,
`src/farmbench/engine/intercropping.ts`,
`src/farmbench/engine/weather.ts`,
`src/farmbench/engine/water-operations.ts`,
`src/farmbench/engine/water-rights.ts`,
`src/farmbench/engine/crop-quality.ts`,
`src/farmbench/engine/value-added-processing.ts`,
`src/farmbench/engine/markets.ts`,
`src/farmbench/tools/registry.ts`,
`src/farmbench/tools/settlement-guard.ts`,
`src/farmbench/catalog/schemas.ts`.

## `lat.md/` references checked

`crops.md`, `land-water.md`, `crop-operations.md`, `marketing-channels.md`,
`events-markets.md`, `finance.md`, `scoring.md`, `invariants.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` — all
present and read; root `README.md` and `CHANGELOG.md` read. `lat.md/tests/**`
and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not read.

## Registry / dispatch spot checks

| Check | Result | Evidence |
|---|---|---|
| Perennial tool names registered once | 9/9 unique; registry throws on duplicates | `src/farmbench/tools/registry.ts` `TOOL_BY_NAME` build |
| Provider visibility | all 9 pass `isAgentAdmitted` (no `placeholder`, no `agentSafe:false`) | `isAgentAdmitted` |
| Phase gating | `M/A/E` for mutations, `*` for read tools; `isToolAvailableInPhase` splits on `/` and maps codes | `registry-types.ts#isToolAvailableInPhase` |
| Availability predicates | none of the 8 define `available`/`prerequisite`; exposed on any standard farm phase | `perennialBlockToolEntries` |
| Alias admission | `field_id`, `crop_id`, `crop`, `training_system`, `lot_id` accepted at handler and validator | handlers use `stringArgAny`; `TOOL_ARG_ALIASES` expansion |
| `cherry` absent from annual catalog | not in `CROP_IDS`; not in `catalog/data/crops/*.json` | `schemas.ts#CROP_IDS`, `isCatalogCropId` |
| Non-catalog crop planting | `plant_field` resolves from catalog and returns `UNKNOWN_CROP` | `registry-work-order-planting.ts` |

## What was not run

- No `bun test`, no full check chain, no typecheck, no `lat check`.
- No fixed-seed dispatcher probe (`invokeTool`) was executed; every "Executed"
  claim is a source-level trace, not an observed run.
- No profitability conclusion is inferred from a seed.

## Summary

- Prompt anchors checked: 25; missing: 0.
- Unexported-by-design symbols: 1 (`applyBlockWork`).
- Source files with zero caller for a claimed-effect helper: flagged as
  findings (disease writer, skipped-year writer).
- `lat.md` references unresolved: 0.
