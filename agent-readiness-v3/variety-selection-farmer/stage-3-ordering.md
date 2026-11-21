# Stage 3 — Ordering

## Intended behavior

`lat.md/machinery-labor#Inputs and upkeep` says input prices respond to macro signals, supplier shocks and bulk purchasing; seed orders pay `seedOrderDepositCents` and check refuge via `seedOrderRefugeCheck`; inputs are bounded by `INPUT_STOCK_CAPS`. `lat.md/catalog-domains#Operations catalogs` pins `seedRateSeedsPerAcre`. The persona orders matched seed with refuge compliance before planting.

## What works now

- `order_input` is live, phase M/A/E (`src/farmbench/tools/registry/inputs.ts:27-134`). Probe with `{ product: 'seed-corn', quantity: 200, variety: 'corn-105rm', refugeAcres: 2, refugeTotalAcres: 40 }` returned `OK` with `productId: 'seed-corn::corn-105rm'`, a certified seed lot (`germinationPct 92`, `vigor 0.92`, `purity 0.99`, `traitLicensed true`), and `specialtyIdentity.approvedSkuId` set.
- The deposit is real and reported: `depositCents = seedOrderDepositCents(costCents, 'seed')` at `src/farmbench/engine/input-market.ts:841`, with the 10% share and cancellation forfeiture defined at `:265-281` and `:307-392`.
- Supplier shocks and fills are live. The same probe produced `INPUT_ETA_REVISED` ("Order rationed by supply shock; revised delivery ETA tick 4"). `supplierOrderFill` (`src/farmbench/engine/input-market.ts:105-133`), `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` (`:46`), `SUPPLIER_STRIKE_PROBABILITY = 0.15` (`:52`), and macro/bulk pricing (`:79-227`) all sit on the live `placeInputOrder` path (`:479-852`).
- Variety availability is priced: `varietyOrderAvailability` gives an early-order discount and lead time (`src/farmbench/catalog/varieties.ts:181-218`), applied to the SKU's base price in `src/farmbench/tools/registry/inputs.ts:103-133`.
- `seedRateSeedsPerAcre` correctly converts catalog seed rates (`src/farmbench/catalog/seed-populations.ts:186-197`); seed rate for corn is 33,500 seeds/ac.

## What is broken / missing now

1. **V-06 (High): refuge compliance is checked and noticed, never enforced.** `placeInputOrder` calls `seedOrderRefugeCheck` and, on a shortfall, posts `SEED_REFUGE_SHORTFALL` with the message "Trait seed order … attests insufficient refuge; **planting-side block applies at planting**" (`src/farmbench/engine/input-market.ts:781-813`). A case-insensitive grep for `refuge` in `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/crop-completion.ts`, and `src/farmbench/engine/crop-operations.ts` returns **zero matches**. The probe's subsequent `plant_field` on the shortfall order succeeded. `refugeComplianceMet` itself is correct (`src/farmbench/engine/specialty-contracts.ts:227-242`, `REFUGE_REQUIRED_PCT = 0.2` at `:224`), and the only live caller is the order-side check. The rule a compliance farmer pays for is a label, not a gate.
2. **V-07 (Medium): the seed stock cap is unreachable.** `INPUT_STOCK_CAPS.seed = 20_000_000` (`src/farmbench/engine/input-market.ts:234-245`) sits far above routine orders. A probe ordering 25,000,000 seeds returned `INSUFFICIENT_FUNDS` (18,000,000c required vs 9,999,820c available) before any fill/rationing path — the agent cannot exercise the cap at starting cash.
3. **V-08 (Medium, shared with stage 4): the agent is not told the seeding rate.** `get_crop_guide` publishes GDD targets and windows but no per-acre seed rate (`src/farmbench/tools/registry/observability.ts:1035-1054`). `seed_units` in `plant_field` is *total* seeds, and population factor is `seedUnits / (seedRate.quantity × acres)` (`src/farmbench/tools/registry-work-order-planting.ts:303-304`). Probe with 200 seeds on 40 acres settled `populationFactor 0.000149` and `yieldPotentialPerAcre 0.0115` — an almost worthless stand that the agent had no published number to avoid.
4. No tool surfaces a "stock shock / enabling tool" opportunity before ordering: `buildObservation` carries `pendingInputs` (`src/farmbench/engine/observe.ts:740,1162`) but no supplier-shock or variety-order opportunity; `src/farmbench/engine/profit-opportunities.ts` has no seed/variety lever.

## Exact fixes

- Carry refuge attestation from the order into plant `effectData` and gate `plant_field`/`activate_work_order` on `refugeComplianceMet(refugeAcres, refugeTotalAcres)`; return `REFUGE_SHORTFALL` with `enablingTool: 'order_input'` instead of a notice-only pass (closes V-06).
- Either lower `INPUT_STOCK_CAPS.seed` into the reachable order range or report `STOCK_OUT`/`PARTIAL_FILL` before the cash check so the cap is observable; keep the current high cap only if it is explicitly documented as non-binding (closes V-07).
- Add `seedRatePerAcre` and `recommendedSeedUnits` to `get_crop_guide` from `seedRateSeedsPerAcre`, and validate `plant_field` `seed_units` against the band with a warning (`src/farmbench/tools/registry/observability.ts:1035`, `src/farmbench/tools/registry-work-order-planting.ts:303`) (closes V-08).
- Add a `variety_order` profit opportunity with `tool: 'order_input'`, `label`, and `requires` so a text-only agent is nudged to order matched seed before planting.
