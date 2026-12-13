# Verification - seed-supply and refuge farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm") and horizon (365 days); no profitability claim is made here.

## What was verified (source-verified)

- `order_input`, `cancel_input_order`, `relicense_seed` registration (`src/farmbench/tools/registry/inputs.ts:158-600`) and `get_input_market` (`src/farmbench/tools/registry/markets.ts:1995-2065`), both with M/A/E or `*` phases.
- Price/fill authority: `macroAdjustedUnitPriceCents`, `supplierOrderFill`, `INPUT_STOCK_CAPS`, shock/strike probabilities, `seedOrderDepositCents`, `placeInputOrder`, `deliverDueInputOrders` in `src/farmbench/engine/input-market.ts`.
- Supply shocks enabled for every run (`src/farmbench/engine/systems.ts:88-112`) and consumed in orders and quotes (`src/farmbench/engine/supply-shocks.ts`, `src/farmbench/tools/registry/market-input-quote.ts`).
- Refuge gate inefficacy (`input-market.ts:1167-1320`; `specialty-contracts.ts:665-1010`; `markets-specialty.ts:560-616`; `registry-work-order-planting.ts:1557-1600`).
- Dead relicensing path and repeatable fine (`inputs.ts:539-551`; `registry-work-order-planting.ts:1105-1122`; `specialty-contracts.ts:380`, `:635-660`).
- Prepaid -> inventory delivery and one-time seed consumption (`input-market.ts:1048-1120`; `registry-work-order-planting.ts:1540-1610`).

## What was not verified

- Any runtime behaviour or profitability.
- Whether the absence of trait seed products makes the refuge/stewardship branch intentionally dormant; even if so, the registered `relicense_seed` recovery path is unreachable and the fine repeats.

## Queries used

- grep `programmeRequiresRefuge|refugeOrderGate|refugeComplianceMet|refugeAcres|refugeTotalAcres` in `src/`.
- grep `seed_receipt|licensingReceipt|traitLicensed|stewardshipAudit|postStewardshipFine` in `src/`.
- grep `INPUT_STOCK_CAPS|supplierStockUnits|shockFrequencyMultiplier` in `src/`.
- Reads of `engine/input-market.ts`, `engine/specialty-contracts.ts`, `engine/supply-shocks.ts`, `engine/systems.ts`, `tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry/market-input-quote.ts`, `tools/registry/markets-specialty.ts`, `tools/registry-work-order-planting.ts`, `engine/varieties.ts`.
- JSON surface: `src/farmbench/tools/input-schema-fallbacks.json` for `order_input`, `cancel_input_order`, `relicense_seed`.

## Evidence summary

- Source-verified: all stage mechanics and all eight findings.
- Committed-artifact: `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/compliance-trade.md`.
- Runtime-probed: none.
- Historical: prior M-64-1/SS-01/SS-04 confirmed resolved; M-64-2/M-64-3 re-confirmed open.
