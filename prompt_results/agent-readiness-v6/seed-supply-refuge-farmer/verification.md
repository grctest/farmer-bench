# Verification

Source-first re-verification on 2026-12-29 against the current `src/`, catalog and `lat.md/` tree. **No runtime probe, fixed-seed run or live model call was performed.** Every claim in this report is `source-verified`; no `runtime-probed`, `committed-artifact` or `historical` claim is used.

## Specification check

- No run was executed, so no seed, ruleset, opening scenario or horizon is claimed as evidence. The nominal persona target (`--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon) is recorded here only to show what a future probe would use.
- `lat.md` non-test sources were read for the design contract: `machinery-labor.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `catalog-domains.md`, `finance.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `lat.md`, `provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`.
- `plans/` and `deferred/` were not read; `lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Registry / schema / dispatch parity (source-verified)

| Item | Check |
|---|---|
| `inputsToolEntries` → `TOOL_REGISTRY` | `registry.ts:198` spreads `inputsToolEntries`; `order_input`, `cancel_input_order`, `relicense_seed`, `mix_tmr` appear once (unique-name assertion at `registry.ts:948`) |
| `marketsToolEntries` → `TOOL_REGISTRY` | `registry.ts:170` spreads `marketsToolEntries`; `get_input_market` appears once |
| `exportToolSchemas` | `registry.ts:1208` projects `providerVisibleTools()`; no placeholder/non-agent-safe flag on these tools |
| `TOOL_ARG_KEYS_BY_NAME` / `fallbackArgKeysFor` | `order_input` includes `product/item`, `quantity/qty`, `supplier/supplier_id`, `variety/varietyId/variety_id`, `deliveryDay/delivery_day/deliverDay`, `refuge*`, `totalAcres*`, seed-lot options, `supplierStock*`; `cancel_input_order` includes `orderId/order_id`; `relicense_seed` is absent from the JSON and falls back to `['action']∪COMMON_TOOL_ARG_KEYS`, which includes `seed_lot_id`; `get_input_market` keys are the read-filter surface |
| `TOOL_ARG_ALIASES` | snake→camel mirroring (`registry-types.ts:261-402`); `seed_lot_id→seedLotId`, `supplier_id→supplierId`, etc.; both spellings survive validation through `aliasExpandedSchema` |
| `validateToolArgs` | `tool-validation.ts:252`: Ajv against `validationInputSchema` (`additionalProperties:false`), then `unsupportedToolArgs`; `order_input` is a closed `inputActionSchema` and rejects undeclared keys |
| `invokeTool` / `invokeToolCore` | `dispatcher.ts:961,1124`: validates, normalizes (`normalizeToolArgKeys`), routes to the real handler; `dry_run` rejected because `inputs` is not in `DRY_RUN_DOMAINS` |

## Argument-surface audit (source-verified)

`order_input` handler reads and schema admits: `product|item`, `quantity|qty`, `supplier|supplier_id`, `variety|varietyId|variety_id`, `deliveryDay|delivery_day|deliverDay`, `refugeAcres|refuge_acres|refuge`, `refugeTotalAcres|refuge_total_acres|totalAcres|total_acres`, `savedSeed|saved_seed|farmSaved`, `germTested|germ_tested`, `germinationPct|germination_pct`, `vigor`, `purity`, `storageCondition|storage_condition`, `harvestYear|harvest_year`, `traitLicensed|trait_licensed`, `supplierStockUnits|supplierStock` (declared, ignored and echoed).

`cancel_input_order` admits `orderId|order_id|order`. `relicense_seed` admits `seedLotId`/`seed_lot_id` (snake present in `COMMON_TOOL_ARG_KEYS` via `V6_HANDLER_ARG_KEYS`; camel arrives by alias expansion). `get_input_market` admits the read-filter aliases it echoes. All three are source-verified.

## Source file presence

All 22 source files cited by the prompt are present, plus:
`src/farmbench/engine/input-supplier-standing.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/market-input-quote.ts`, `src/farmbench/tools/registry/market-input-read.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/tools/registry/schema-extras.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/clock.ts`, `src/farmbench/catalog/data/supply-shocks/shocks.json`, `src/farmbench/catalog/data/products/*.json`, `src/farmbench/catalog/data/crops/*.json`.

## Catalog facts used

| Fact | Value | Evidence class |
|---|---|---|
| Supply-shock categories | fuel, fertilizer, parts, grid, bridge, broadband — **no seed** | source-verified |
| Seed supplier | `coop_standard` only; `strike_exposure:null`, `price_shock_events:null` | source-verified |
| Seed `price_index` | `null` for every `seed-*` product | source-verified |
| Seed base prices | 1c/seed (corn, soybean, winter_wheat, sorghum, sunflower, dry_bean, sugar_beet, cut_flowers, sunflower_flowers); lb/bu for others | source-verified |
| `INPUT_STOCK_CAPS.seed` | 20,000,000 units | source-verified |
| No `refuge` document string | none in `SPECIALTY_PROGRAMME_TERMS[*].documents` or catalog data | source-verified |

## Symbol / semantic checks (summary)

| Check | Result | Evidence class |
|---|---|---|
| `supplierOrderFill` callers | 0 outside its declaration — dead helper; live fill inline in `placeInputOrder` (@lat anchor drift) | source-verified |
| `seedOrderDepositCents` callers | reported in `placeInputOrder` data only; cancellation uses the equal `seedOrderCancellationFeeCents` | source-verified |
| `seedOrderRefugeCheck` callers | `placeInputOrder` response only (non-strict fallback) and `createPlantingWorkOrder` (strict branch) | source-verified |
| `refugeOrderGate` reachability | cannot return non-OK (no programme document matches `/refuge/i`) | source-verified |
| `consumeSeedInventoryForPlantOrder` callers | `createPlantingWorkOrder` (bound proposal) and `runScheduler` (queued activation) — one-time idempotency holds | source-verified |
| `deliverDueInputOrders` caller | `createMarketSystem` morning pass (`market-system.ts:1008`) | source-verified |
| `catalogSystemOptions` shock enable | `const shocksEnabled = true` (`systems.ts:101`) — M-64-1 resolved | source-verified |
| `observe.ts` pendingInputs | filters nonexistent `input_order` kind (`observe.ts:467`) | source-verified |
| `invariants.ts` uniqueness / ledger | unique lot/schedule ids (`:1462,1471`), cash = ledger cash (`:286`) | source-verified |
| `invariants-advanced-systems.ts` | `assertSupplyShocks` (`:323,1185`) validates shock records | source-verified |
| `scoring.ts` | inventory at basis (`:852`), prepaid at par (`:911`) | source-verified |

## Re-audit guard against prior notes

| Item | Status | Evidence class |
|---|---|---|
| M-64-1 (shock system gating) | Resolved in current source (`systems.ts:101`) | source-verified |
| SS-01 (seed consumed once) | Holds (`input-market.ts:1490-1535`, `scheduler/index.ts:1466-1530`) | source-verified |
| SS-04 (fill engine-derived) | Holds on the live path; caller stock is echoed in `ignoredArgs`; helper itself dead (SSR-10) | source-verified |
| M-64-2 (no refuge document) | Still open — SSR-02 | source-verified |
| M-64-3 (planting refuge unreachable) | Still open — SSR-02 | source-verified |

## Limitations

- No runtime tree mutation was applied in this audit; source was not modified.
- Any runtime behaviour (success of an order, a plant, a settlement) is not claimed here. `runtime-probed` is absent from the evidence set.

