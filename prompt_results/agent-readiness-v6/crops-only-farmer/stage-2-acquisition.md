# Stage 2 — Acquisition

**Question:** Do `order_input`, input-market pricing, supplier shocks, bulk rules, deposits and `pendingInputs` deliver seed before planting, with no silent consumption of undelivered inputs?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `order_input` registered with catalog quoting and ETA | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `lat.md/tool-catalog.md` line 39 | source-verified | Pass |
| Prices come from catalog/live state, not caller | `lat.md/remediation-state.md` wave 1: markets quote inputs from catalog and live state | source-verified | Pass |
| Refuge bounds validated, notices only on real shortfalls | `inputsToolEntries` refuge validation (`lat.md/remediation-state.md:51`) | source-verified | Pass |
| `absorbInputDelivery` / `pendingInputs` wiring | `tool-catalog.md` line 39: `dueDay`/`etaTick` for next-morning delivery; `NEEDS_INPUT_DELIVERY` rejection | source-verified | Pass |
| Seed charge waits for a bound work order | `src/farmbench/tools/registry-work-order-planting.ts` lines 89–96 (`isBoundWorkOrder`), consumption at line 1258 | source-verified | Pass |
| Supplier shocks affect price/availability | `engine/supply-shocks.ts` with lifecycle/expiry | source-verified | Pass |

## Trace

- **Tools/actions:** `order_input`, `get_input_market`, `manage_inputs status`, `get_observation` (`pendingInputs`).
- **Availability:** phase-gated in M/A; no certification prerequisite for seed/fertilizer.
- **Handler:** catalog price + deposit, delivery `dueDay`/`etaTick`, pending order record.
- **Engine mutation:** cash debit for deposit/price, `pendingInputs` record, supplier standing/shock state.
- **Night caller:** delivery absorption at next-morning tick (`lat.md/tool-catalog.md`).
- **Observation:** `pendingInputs` with due day; planting before delivery returns `NEEDS_INPUT_DELIVERY`.

## What works

This stage is source-verified end-to-end: inputs are catalog-priced, delivered on a stated day, and planting refuses to consume undelivered seed. The current source contradicts the stale design claim that a `proposed` planting order consumes seed — `isBoundWorkOrder` requires `active`/`reserved` before `consumeSeedInventoryForPlantOrder` runs.

## What is broken or missing

Bulk discounts and supplier shocks are priced through catalog/live state but the agent cannot see the discount threshold before ordering unless it reads the input-market tool; no single `inputPlan` view combines price, lead time and standing. Deposits are charged at order time; if an order is cancelled, the refund path is not published in the status tool.

## Fix

Add a `bestInputQuote` view to `get_input_market` with `dueDay`, `bulkTier`, `standingEffect` and `refundPolicy`, and echo `ignoredArgs` for caller-supplied prices.

## Regression scenarios

- **Positive:** `order_input seed-corn 200lb` returns `dueDay`, a catalog price and a pending record; `plant_field` the same day returns `NEEDS_INPUT_DELIVERY`.
- **Negative:** a caller supplies `pricePerUnit: 1`; the quote matches the catalog and the key is echoed in `ignoredArgs`.
