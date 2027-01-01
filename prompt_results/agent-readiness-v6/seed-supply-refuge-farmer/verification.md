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


---

## Post-remediation verification (2026-12-31)

Source-first re-verification against the edited tree, followed by targeted unit tests. No full suite, no fixed-seed 365-day dispatcher probe, no live model provider.

### Commands run (all with `timeout 180`)

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-seed-supply-refuge-farmer.test.ts` | 27 pass, 0 fail |
| `bun test tests/unit/w1-input-market.test.ts tests/unit/agent-readiness-v6-input-bulk-buyer-farmer.test.ts` | 22 pass, 0 fail |
| `bun test tests/unit/engine/ip-identity-state-gates.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 17 pass, 1 fail (pre-existing `plant_field` `operator` arg not admitted by the boundary schema; unrelated to these findings) |
| `bun test tests/strict-policy-gates.test.ts tests/unit/engine/specialty-input-depth.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts` | 25 pass, 0 fail |
| `bun test tests/unit/w1-input-market.test.ts tests/unit/engine/enh-input-market-honesty.test.ts` | 19 pass, 2 fail (pre-existing `manage_sprayer`/`amend` echo tests, unrelated) |
| `bun test tests/unit/catalog/products.test.ts` | fails on pre-existing product-count assertion (expected 68, actual 79); the changed `price_indices` expectation passes |
| `bunx biome check <16 touched files>` | 0 errors, 5 pre-existing lint warnings |

### Source re-check results after remediation

| Claim | Current source | Evidence class |
|---|---|---|
| Seed supply shock exists | `catalog/data/supply-shocks/shocks.json` `shock-seed-shortage`; `SupplyShockCategorySchema` admits `seed` | source-verified + tested |
| Seed supplier risk + alternate supplier | `coop_standard` `strike_exposure:true` / `price_shock_events:true`; `seed_alt` supplier offers `seed` | source-verified + tested |
| Refuge requirement active and gated | `refuge_record` in `ip_corn`/`ip_soybean`/etc.; `refugeOrderGate`; `createPlantingWorkOrder` and `createZonedPlantingWorkOrder` refuge blocks | source-verified + tested |
| Stewardship licence is engine-derived | `mintOrderedSeedLot` quality; caller quality/licence args rejected; `requireSeedInventoryForPlantOrder` returns `LICENSE_REQUIRED` for any matched unlicensed lot; fine posted once | source-verified + tested |
| Neutral standing fills completely | `inputAvailabilityFactor(0.5) === 1` | source-verified + tested |
| Refuge records never synthesised | `persistedRefugeAcres` picks one complete pair; `deriveIdentityRecord` never substitutes `field.acres` for the denominator | source-verified + tested |
| Variety lot on-hand visible | `productFamilyMatches` for exact SKU or `sku::variety` | source-verified + tested |
| Observation pending inputs | `observe.ts` `logistics.pendingInputs` accepts `input_delivery`; top-level `pendingInputs` lists them | source-verified + tested |
| Shock draw per order attempt | `inputMarket.orderSequence` appended to strike and price-shock draw keys in order and quote | source-verified + tested |
| Fractional lb/bu seed units | `wholeSeedUnitsForRate` rounds up; seed-count units keep integer contract | source-verified + tested |
| Seed price timing + variety premium | `seed` price index + `MACRO_COUPLING_BETAS.seed`; `orderValuePremiumPct` applied to gross order value | source-verified + tested |
| Relicense idempotence | `alreadyLicensed: true`, `fineCents: 0`, no cash movement | source-verified + tested |
| Substitute named and priced | order result `substitutes`, `substituteSku`, `substituteUnitPriceCents`, `substituteUnit` | source-verified + tested |
| Saved-seed quality engine-derived | `mintOrderedSeedLot` 75 / 0.8 / 0.95; caller values rejected | source-verified + tested |

### Limitations

- No fixed-seed 365-day probe was run, so economic profitability is not claimed.
- Pre-existing failures in `tests/unit/engine/enh-input-market-honesty.test.ts`, `tests/unit/engine/ip-identity-preserved-settlement.test.ts`, `tests/unit/engine/planting-establishment.test.ts`, `tests/unit/w4-inputs.test.ts` and `tests/unit/catalog/products.test.ts` (product count) were observed and are unrelated to these findings; they were not introduced by this remediation.
