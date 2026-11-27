# Stage 4 — Yield path

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Compare advisory `record_block_yield` with productive `harvest_perennial_block`: bounded annual history, duplicate-year rejection, juvenile gate, quality factors, and whether caller-entered yield can create economic value without a live producer.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` orders 150.6/150.5 | both `field_work`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS` | `fieldId`, `yieldScore` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | number typing on `yieldScore` |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` yield/harvest invokes | yield handler maps identity/no-op to `PRECONDITION_FAILED`/`OK`; harvest passes `context.seed` |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `#harvestBlock`, `#perennialBlockFactor` | history slice to `MAX_BLOCK_YIELD_HISTORY` (4); harvest appends an inventory lot |
| Scheduler / Night caller | none (synchronous) | — |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#PerennialBlockState` | `yieldHistory` bounded and year-keyed |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | lot and block history visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav` | advisory record posts nothing; harvest lot carries value |

## Positive path

`recordBlockYield` appends `{year, score}` when finite, non-negative, and no same-year entry exists, then slices to four entries. `harvestBlock` checks bearing age, rejects duplicate same-year harvest, computes `qualityFactor` from `perennialBlockFactor` (age, prune, load, biennial history, seeded noise), multiplies by `TRAINING_SYSTEM_FACTORS` yield factor, and returns a graded `FRUIT-<fieldId>-<year>` lot with `saleRedirect: ['sell_perennial_fruit']`.

## Negative / guard path

`record_block_yield` is a no-op (mapped to `PRECONDITION_FAILED`) for a missing block, non-finite/negative score, or duplicate year. `harvestBlock` returns `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `NOT_BEARING`, or `ALREADY_HARVESTED` without creating a lot. A caller-entered yield cannot itself mint cash: it only changes `yieldHistory`, which `perennialBlockFactor` reads for the biennial adjustment.

## Findings

- **F17-02 (Medium):** caller-supplied `yieldScore` enters `yieldHistory` via `record_block_yield` and is read by `perennialBlockFactor`, so an agent can perturb the quality factor of a later real harvest without a producing action. Fix: reserve history writes to `harvestBlock` or tag caller records as advisory-only and exclude them from the biennial branch.
