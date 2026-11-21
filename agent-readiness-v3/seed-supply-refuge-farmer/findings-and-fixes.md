# Findings and fixes - seed-supply and refuge farmer (v3)

Fresh audit of prompt 64. No v1/v2 folder exists for this scenario, so there are no inherited findings to re-status; every item below is NEW. "Open by data/calibration" means the code is wired but the catalog values needed to exercise it are absent. Severity is relative to this persona's premise that supply security is the edge.

## F-01 - Seed shortage never blocks or delays planting (High, NEW)

**Finding.** `plant_field` falls back to a synthetic provisional seed cost when the agent does not hold enough matching seed. Probe (seed 1): with zero seed inventory, `plant_field({cropId:'corn', seedUnits:100000})` returned `OK`, created active `WO-001`, and debited 30,209c. The scheduler has no seed-inventory gate. Buying seed early is therefore cosmetic; "never short" has no teeth.

**Source.** `src/farmbench/tools/registry-work-order-planting.ts:327-372` (`matchingSeedQty` gate and `provisionalCropSeedCostCents` fallback), `:947-1002` (zone variant); `src/farmbench/engine/scheduler/index.ts#runScheduler:244`, loop `:333-419` (crew/machine/qualification/trafficability only); `src/farmbench/engine/observe.ts#buildObservation:643`, `pendingInputs` at `:740-758` (no shortage alert).

**Fix.** Require real inventory before creating an active plant order. On `matchingSeedQty < seedUnits`, return `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'`, `productId: 'seed-<crop>'`, and required `quantity`; or queue the order with a resume condition that clears on delivery. Remove the provisional fallback for dispatcher runs behind an explicit legacy flag. Add a scheduler/activation check so a lot cannot be consumed twice and no plant runs before its ETA. Add a seed-1 regression: planting without seed is refused with the enabling hint.

## F-02 - No seed shock, strike, price index, or substitute can reach a seed order (High, NEW; open by data)

**Finding.** All shock definitions are fuel/fertilizer/parts/grid/bridge/broadband; none is category `seed` or lists `seed` in `affected_product_categories` (`src/farmbench/catalog/data/supply-shocks/shocks.json`). The only seed supplier `coop_standard` has `strike_exposure:null`, `price_shock_events:null` (`catalog/data/products/manifest.json:47-78`), and every seed SKU has `price_index:null` (`catalog/data/products/seed.json`). Probe: `get_supply_shocks` empty all year, `state.supplyShocks === undefined`, every order `priceMultiplier:1, priceShockApplied:false, rationingPct:100, substituteUsed:false`.

**Source.** `src/farmbench/engine/input-market.ts:46-52` (probabilities), `:560-580` (strike draw), `:613-650` (macro + price-shock draw), `#macroAdjustedUnitPriceCents:79-102`; `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier:108-127`, `#rationedSupplyQuantity:158-191`, `#revalidateSupplyShockExposure:350-566`; `src/farmbench/tools/registry/advanced-systems.ts:209-249`.

**Fix.** Add a seed-category shock with multiplier/rationing/substitutes and sourced provenance to `shocks.json`; set strike/price-shock flags on a seed supplier (or add one) in `products/manifest.json`; give seed SKUs a `price_index` and add a seed row to `MACRO_COUPLING_BETAS` (`input-market.ts:36-43`). Make `rationedSupplyQuantity` substitutes map to an orderable SKU so rerouting is a real action.

## F-03 - Spurious INPUT_ETA_REVISED notice on every order (Medium, NEW)

**Finding.** `order_input` appends an ETA-revision notice whenever `rationingPct > 0`, but the neutral value with no shocks is 100, so the guard is always true. Probe: one unshocked seed order produced `"Order rationed by supply shock; revised delivery ETA tick 4"`.

**Source.** `src/farmbench/tools/registry/inputs.ts:255-282` (guard at `:258-260`); `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct:129-140` (returns 100 when no active shock).

**Fix.** Change the guard to `rationingPct < 100` (or `fulfillable < requestedQuantity`) and name the started shock in the message.

## F-04 - Zero-acre refuge attestation is a HARNESS_ERROR (Medium, NEW)

**Finding.** Probe: `order_input({refugeAcres:0, refugeTotalAcres:0})` returned `HARNESS_ERROR: "total acres must be finite and positive"` because `refugeComplianceMet` throws `RangeError` for `totalAcres <= 0` and nothing validates at the boundary. An agent gets an unrecoverable-looking harness fault instead of a correction.

**Source.** `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck:288-305`, `#placeInputOrder:781-791`; `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet:227-242`.

**Fix.** Validate at `src/farmbench/tools/registry/inputs.ts:161-244`: require `refugeTotalAcres > 0` and `0 <= refugeAcres <= refugeTotalAcres`; return `VALIDATION_ERROR` with the accepted band and `enablingTool: 'order_input'`.

## F-05 - Refuge gate waived at audit; no programme requires a refuge document (Medium, NEW)

**Finding.** `specialtyIdentityGates` passes `refuge` whenever `refugeTotalAcres === undefined`, and no `SPECIALTY_PROGRAMME_TERMS.documents` array includes a refuge row. A lot with no refuge attestation settles as refuge-compliant. `get_specialty_terms` does not publish the 20% requirement before ordering.

**Source.** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates:580-630` (refuge at `:615-618`), `#REFUGE_REQUIRED_PCT:224`, `#SPECIALTY_PROGRAMME_TERMS:430-529`; `src/farmbench/tools/registry/markets-specialty.ts` (`get_specialty_terms`).

**Fix.** Fail closed for refuge-requiring programmes: require persisted refuge acres when a refuge document is part of the programme (add that document row), and surface `requiredRefugePct: 0.2` plus `enablingTool: 'order_input'` in `get_specialty_terms` and on failed settlement.

## F-06 - get_input_market exposes no supplier state (Medium, NEW)

**Finding.** Probe: `get_input_market({productId:'seed-corn'})` returned `{"available":0,"discountCents":0}` because the tool only echoes caller arguments through pure helpers. The agent cannot see lead time, bulk tiers, stock caps, strike/shock exposure, or live quotes before planting.

**Source.** `src/farmbench/tools/registry/markets.ts:1620-1644`; contrast the working `pendingInputs` in `src/farmbench/engine/observe.ts#buildObservation:643`, `:740-758`.

**Fix.** Rewrite the handler to read `context.catalog.products.supplier_policies`, `INPUT_STOCK_CAPS`, and `state.supplyShocks`, returning per-supplier delivery, tiers, caps, flags, and current quote; add a shortage alert in `buildObservation` when a ready field has no matching seed lot.

## F-07 - Provisional seed economics and unbindable cap (Medium, NEW; open by calibration)

**Finding.** Every seed SKU is a 1-cent provisional floor with `provenance.source:'estimate'`; `SAVED_SEED_PRICE_SHARE = 0.3`, `INPUT_STOCK_CAPS.seed = 20_000_000`, and seed-count/population bands are broad estimates. The cap never binds routine orders, and the only way to see a partial fill is to fabricate `supplierStockUnits`. This is the local instance of the cross-persona fixed-cost/yield calibration residual.

**Source.** `src/farmbench/catalog/data/products/seed.json`; `src/farmbench/catalog/data/products/manifest.json:130-166`; `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS:234-245`, `#SAVED_SEED_PRICE_SHARE:263`; `src/farmbench/catalog/seed-populations.ts:35-97`, `#seedRateSeedsPerAcre:186-199`.

**Fix.** Source-backed seed prices, caps, and populations; publish the applied cap in order results; add a seed-1 regression for a real partial fill. Do not assert a profitability floor until external calibration lands (`lat.md/validity-evidence.md#Baselines`).

## F-08 - Verified working mechanics (Low, NEW; no fix required)

Deposit (10% of cost) and cancellation fee are one number; bulk discounts apply to filled quantity; `deliveryDay`/ETA and `pendingInputs` work; refuge shortfall notice fires; saved trait seed defaults unlicensed and is fined 50,000c at planting/activation; `relicense_seed` clears the breach; partial fill via `supplierStockUnits` works.

**Source.** `src/farmbench/engine/input-market.ts#seedOrderDepositCents:274-281`, `#cancelInputOrder:312-394`, `#mintOrderedSeedLot:422-476`, `#placeInputOrder:479-852`; `src/farmbench/tools/registry/inputs.ts#inputsToolEntries:26-503`; `src/farmbench/tools/registry-work-order-planting.ts:403-419`; `src/farmbench/tools/registry-work-order-activation.ts:316-369`.

**Fix.** None. Preserve these behaviours when implementing F-01 (especially the explicit-relicence recovery path).

## Status summary

- Code-level fixes to land: F-01, F-03, F-04, F-05, F-06.
- Need catalog/calibration data or a product decision: F-02, F-07 (and the profitability consequence in F-01's verification).
- Verified working: F-08.
