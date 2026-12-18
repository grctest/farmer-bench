# Verification

## Scope and constraints observed

- **No tests were run** (`bun test`, `npm test`, harnesses, CI checks) — operator constraint.
- **No fixed-seed dispatcher probe was run** — operator did not authorize it. Runtime behaviour was **not re-probed**; every runtime claim in this folder is marked `[not re-probed]`.
- **No live model/provider API** and **no subagents** were used.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the eleven Markdown files in `prompt_results/agent-readiness-v6/flower-value-added-farmer/` were written.
- Any prior report in the target folder was treated as a historical lead only; the folder was empty at audit start and the prior-status statements came from the prompt's own "Current implementation notes (post-remediation)" section (`[historical]`).

## Evidence class legend

| Tag | Meaning |
|---|---|
| `[source-verified]` | Derived by direct read of current `src/farmbench` / `lat.md` source in this session. |
| `[source-derived]` | Arithmetic or control-flow implication computed from source constants and branches; not a runtime measurement. |
| `[committed-artifact]` | A dated committed file (docs, reference JSON, prior note). Not proof of current behaviour. |
| `[historical]` | Prior-audit claim used only as a lead. |
| `[not re-probed]` | Runtime behaviour that was deliberately not re-checked. |

## Audit configuration recorded for every matrix

- Seed: `--seed 1` (recorded example; no probe) `[source-verified as a configuration value]`
- Ruleset id: `realism_v1` — `src/farmbench/engine/run-config.ts#resolveRunConfig` → `rulesetId: 'realism_v1'` `[source-verified]`
- Opening scenario/state: `src/farmbench/engine/scenario.ts#buildStartingState`; `STARTING_CASH_CENTS = 10_000_000`; 40-acre base field, two opening zones; opening fleet, structures and herds; no apiary `[source-verified]`
- Active domains: `farm`, `livestock`, `machinery`, `storage` from `src/farmbench/engine/active-domains.ts#activeDomains` over that opening state `[source-verified]`
- Horizon: 365 days × 4 phases = 1,460 ticks — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR` `[source-verified]`

## Registry / dispatcher parity checklist (prompt section 4)

| Required symbol | Current file / location | Result |
|---|---|---|
| `TOOL_REGISTRY` | `src/farmbench/tools/registry.ts:163` (value-added spread), `:196` (crop-animal expansion) | `[source-verified]` present; frozen `TOOL_BY_NAME` throws on duplicates |
| `providerVisibleTools` | `registry.ts:968–970` | `[source-verified]` filters `placeholder !== true && agentSafe !== false` |
| `availableToolsForState` | `registry.ts:1054–1078` | `[source-verified]`; value-added tools ungated; `sell_product` exposed on `hasValueAddedInventory` |
| `validateToolArgs` | `runner/tool-validation.ts` (import at `dispatcher.ts:138`; invoked at `dispatcher.ts:1362`) | `[source-verified]` |
| `normalizeToolArgKeys` | `tools/registry-types.ts:354–402`; applied at `dispatcher.ts:1361` | `[source-verified]` |
| `TOOL_ARG_KEYS_BY_NAME` | `tools/input-schema-fallbacks.ts:297`; `VALUE_ADDED_HANDLER_ARG_KEYS` at `:237–242` (`process_value_added_batch: ['packaged']`) | `[source-verified]` |
| `invokeTool` / `invokeToolCore` | `runner/dispatcher.ts:944`, `:1084` | `[source-verified]` guard chain and idempotency present |

## Raw supply / postharvest checklist

| Required symbol | Current location | Result |
|---|---|---|
| `buildPostharvestLine`, `POSTHARVEST_LINES` | `engine/postharvest.ts:367`, `:46` | `[source-verified]` |
| `processHarvestLot` | `engine/postharvest.ts:500–732` | `[source-verified]`; flower lots accepted, `ALREADY_GRADED` guard, one-time consumption |
| `lotQuantityKg`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | `engine/postharvest.ts:229`, `:199` (7 days) | `[source-verified]`; bunches converted via `flowerBunchesToPounds` |
| `advancePostharvestNight` | `engine/postharvest.ts:739`; called at `labor-system.ts:535` | `[source-verified]` |
| `cropAnimalExpansionToolEntries` | `tools/registry/crop-animal-expansion.ts:71` | `[source-verified]` |
| `consumeInventoryQuantity` | `engine/storage-logistics.ts:873–917` | `[source-verified]`; full consumption deletes the lot (basis of VA-10) |

## Processing / batches checklist

| Required symbol | Current location | Result |
|---|---|---|
| `PROCESSING_LINES` | `engine/value-added-processing.ts:56–196` | `[source-verified]`; bouquet/wreath/dried_flowers with flower aliases |
| `buildProcessingLine` | `:739–813` | `[source-verified]`; `ALREADY_INSTALLED` before posting, cash gate, NAV structure |
| `processValueAddedBatch` | `:887–1190` | `[source-verified]`; per-line/day kg, whole bunch counts, cost, positive `processed_*` lots |
| `rawInputProductId`, `rawLotQuantityKg` | `:247`, `:263` | `[source-verified]`; `cut_flowers`/`sunflower_flowers` → `flower` |
| `MAX_PROCESSING_BATCHES` (24), `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (25) | `:291`, `:398` | `[source-verified]` |
| `valueAddedToolEntries` | `tools/registry/value-added-processing.ts:85` | `[source-verified]` |
| `FinishedGoodSaleBlockWithSpoilage` | `engine/value-added-processing.ts:41–43` | `[source-verified]` new symbol present |

## Shelf life / spoilage / alerts checklist

| Required symbol | Current location | Result |
|---|---|---|
| `advanceProcessingNight` | `engine/value-added-processing.ts:1196`; Night caller `labor-system.ts:533`, gated at `:1173` | `[source-verified]` |
| `SHELF_LIFE_SPOILAGE_SHARE` (0.6) | `:294` | `[source-verified]` |
| `GRADED_LOT_ID_SUFFIX` (`-GRADED`) | `:406` | `[source-verified]` |
| `valueAddedAlerts`, `postharvestAlerts` | `engine/observe-alerts.ts:2229`, `:2458`; spread at `engine/observe-views.ts:5074–5075` | `[source-verified]` |
| `VALUE_ADDED_PENDING_EXPIRY_DAYS` (7) | `engine/observe-alerts.ts:2226` | `[source-verified]` new symbol present |

## Sale / traceability checklist

| Required symbol | Current location | Result |
|---|---|---|
| `finishedGoodSaleGate` | `engine/value-added-processing.ts:625–666` | `[source-verified]` |
| `finishedGoodPriceCentsPerKg` | `:206–214` | `[source-verified]` in-code register (VA-06) |
| `marketsToolEntries` / `sell_product` | `tools/registry/markets.ts:292`, `:912` | `[source-verified]` |
| `marketChannelsToolEntries` / `sell_direct` | `tools/registry/market-channels.ts:466` | `[source-verified]` |
| `settledLotPriceCents` | `engine/market-sale-paths.ts` (called at `market-channels.ts:1204`, `markets.ts:807`) | `[source-verified]` |
| `finishedGoodSaleBlock`, `traceabilityComplete` | `engine/food-safety.ts:464`, `:432` | `[source-verified]` |
| `recordChainAudit` | `engine/chain-audit.ts:117` | `[source-verified]`; evidence rule is work-order-based (VA-08) |
| `getLotProvenance` | `tools/registry/quotes.ts:613–668` | `[source-verified]`; VA-05 resolved, VA-10 edge case |

## Observation / durability checklist

| Required symbol | Current location | Result |
|---|---|---|
| `buildObservation` | `engine/observe.ts` (tool `get_observation` at `registry/observe.ts:316`) | `[source-verified]` |
| `postLedgerEntry` | `engine/ledger.ts` | `[source-verified]` |
| `scoreFarmRun`, `computeNav` | `engine/scoring.ts` | `[source-verified]` |
| `detailedNavSync` | `engine/state/nav.ts:84–86` | `[source-verified]`; delegates to `computeDetailedNav` |
| `assertValueAddedState` | `engine/state/invariants-extra.ts:958`; hub `invariants.ts:158` | `[source-verified]` |
| `assertHistoryAndGradedLots` | `invariants-extra.ts:2318`; hub `invariants.ts:144` | `[source-verified]` |
| `assertCertifications` | `invariants-extra.ts:900`; hub `invariants.ts:209` | `[source-verified]` |

## Invented-symbol guard

No report document cites `bouquetBatch`, `wreathLine`, `driedStemLot`, `flowerPackagingState` or `floristFinishedGood`. Every cited symbol was located by grep/read in current source; a symbol that could not be located was not cited. `[source-verified]`

## What this audit does NOT establish

- No runtime dispatcher call, season run, seed-1 profit figure, or invariant sweep was executed. `[not re-probed]`
- No claim that any prior dated artifact (`docs/reference/scripted-year-baseline.json`, golden shards, `lat.md` prose) still matches today's source; those are `[committed-artifact]` only.
- No legal/food-safety judgment beyond what the engine's gates enforce; cheese/canning/freezing/curing/grain/livestock recipes were out of scope except as shared line/food-safety owners.
- No fix was applied to source, tests, catalogs, config or `lat.md/`; the proposed fixes are specifications only.

## Verdict restatement

- Overall: **Partially functional** `[source-verified]`.
- Technical support: **Partially functional** `[source-verified]` — core loop wired, eight findings open (six Medium, two Low).
- Economic viability: **conditionally positive for bouquet, thin/negative for wreath and dried at full harvest book value** `[source-derived]`; not runtime-probed, and no persona profitability is certified.
- Runtime outcome: **Not verifiable from this audit** `[not re-probed]`.
