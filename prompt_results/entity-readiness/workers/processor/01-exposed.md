# Exposed — registry surface and processor identity

Covers the **Exposed** gate and section-3 **stage 1 (Identity and catalog)**. Evidence class:
`source-verified`; no runtime probe was performed.

## What the entity is

The processor is a **market-catalog counterparty**, not a neighbour or a landlord. The two shipped
processors are `prairie_processing` ("Prairie Processing") and `county_lockup` ("County Custom
Processing"), each declaring `reputation_key: "processor:<id>"`. The welfare/quality reputation
key is `COUNTERPARTY.processor = 'processor'`, pre-seeded with every other `COUNTERPARTY` value in
`buildStartingState`.

## Evidence matrix

| Check | Result | Anchor / symbol | Evidence class |
|---|---|---|---|
| Catalog record exists | Two records under `markets.processors`, each typed by `ProcessorDefinitionSchema` (`id`, `name`, `reputation_key`) | `src/farmbench/catalog/data/markets/markets.json`; `src/farmbench/catalog/schemas.ts#ProcessorDefinitionSchema` | source-verified |
| Processor reputation key | Catalog validator rejects duplicates and any `reputation_key !== processor:${id}` | `src/farmbench/catalog/markets.ts#parseMarketCatalog` | source-verified |
| Reputation key constant | `COUNTERPARTY.processor = 'processor'` | `src/farmbench/engine/reputation.ts#COUNTERPARTY` | source-verified |
| Opening persistence | `createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours])` seeds a neutral record for `processor`; persisted in `FarmState.reputation` | `src/farmbench/engine/scenario.ts#buildStartingState`; `src/farmbench/engine/reputation.ts#createReputationState` | source-verified |
| Bounds invariant | Every persisted reputation record is validated: integer score 0..100, non-negative counters, valid day | `src/farmbench/engine/state/invariants-community.ts#assertReputation` | source-verified |
| Neighbour/landlord catalogs | `neighbours.json` has 7 neighbours and `landlords.json` has `landlord-hansen`; neither exposes `processor` (by design — processor lives in the market catalog) | `src/farmbench/catalog/data/community/neighbours.json`, `landlords.json` | source-verified |
| Per-processor key materialized | **No.** `processor:prairie_processing` / `processor:county_lockup` is never seeded or written by any live path; `resolveProcessorReputationKey` falls back to base `processor`. PR-M1 open | `src/farmbench/engine/reputation.ts#resolveProcessorReputationKey`; no live writer | source-verified |
| Tool registration uniqueness | One `send_to_processing` at order 66, domain `markets`, action `process`, phase `M/A/E`; one `get_processor_queue` at 74.1 (read-only, `*`); one `get_reputation` at 83; one `get_market_standing` at 80; one `sell_product` at 52 | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/registry/community.ts#communityToolEntries`; `src/farmbench/tools/registry.ts#TOOL_BY_NAME` (duplicate-name throw) | source-verified |
| Provider visibility | No processor tool is marked `placeholder: true`; `providerVisibleTools` admits all non-placeholders and aliases | `src/farmbench/tools/registry.ts#providerVisibleTools#isAgentAdmitted` | source-verified |
| Exported closed schema | Generated via `fallbackInputSchema` + `withRequiredArgs`; keys include `head`, `headCount`, `herd_id`/`herdId` alias closure, `species`, `pickupDay`, `pickup_day`, and (via `PROCESSOR_PICKUP_HANDLER_ARG_KEYS`) `pickupYearIndex`/`pickup_year_index`; `additionalProperties: false` | `src/farmbench/tools/input-schema-fallbacks.ts#PROCESSOR_PICKUP_HANDLER_ARG_KEYS`; `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified |
| Alias normalization | `head`→`headCount`, `herd_id`→`herdId`, `pickup_day`→`pickupDay`, `pickup_year_index`→`pickupYearIndex`, `head_count`→`headCount` at the invoke boundary | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys` | source-verified |
| Schema / handler parity | `send_to_processing` reads `headCount`, `species`, `herdId`, `pickupDay`, `pickupYearIndex`, `transportCondition`/`transport`, and echoes ignored price/grade/capacity keys; unknown declared keys are rejected by `validateToolArgs` | `src/farmbench/tools/registry/markets.ts` (`send_to_processing` invoke); `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |

## Trace

1. `TOOL_REGISTRY` is built once from `orderedTools`; duplicate names throw in `TOOL_BY_NAME`.
2. `providerVisibleTools` filters `placeholder !== true`; no processor entry is a placeholder.
3. `exportToolSchemas` emits a closed `inputSchema`; `validationInputSchema` is the domain-wide
   `validationSchemaFor(domain, true)` with snake/camel alias expansion.
4. `availableToolsForState` admits `send_to_processing`/`sell_product`/`manage_livestock` only when
   `hasDomain(state, 'livestock')` (true at the standard opening: herd `H-001`, 60 layers), and
   `get_processor_queue`/`get_reputation`/`get_market_standing`/`get_standing` are `*` reads.

## Status

- **Exposed: pass with caveat.** Base `processor` identity and reputation key are exposed and
  persisted; the catalog's per-processor `reputation_key` is never materialized as state, and two
  advertised processor paths (PR-H1) are not gated by standing.
- Finding: **PR-M1** (per-processor key never seeded/written; PR-M1 remains open).
- Finding: **PR-L2** (catalog `reputation_key` validated but unused; `counterpartyKind` does not
  classify `processor:<id>`).
- Finding: **PR-L3** (second catalog processor is unreachable; outlets always select index 0).

