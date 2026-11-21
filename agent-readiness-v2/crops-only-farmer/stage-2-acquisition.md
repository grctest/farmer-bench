# Stage 2 — Acquisition

The agent orders seed, fertilizer, lime, and crop protection, waits for `pendingInputs` to clear, then plants. The core ordering path works, and the v1 critical same-day duplicate-notice crash is **FIXED**. The remaining gap is the discovery tool (F-11), not ordering itself.

## Intended behaviour (design)

- `order_input` prices and fills orders with macro adjustments, supplier shocks, rationing, deposits, and bulk rules; a scheduled delivery row and `pendingInputs` entry track the ETA (`lat.md/machinery-labor#Inputs and upkeep`, `lat.md/tools#Observations`).
- Macro-adjusted unit prices and supplier shocks are in `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`, `#supplierOrderFill`, `#INPUT_STOCK_CAPS`, `#SUPPLIER_PRICE_SHOCK_PROBABILITY`, `#SUPPLIER_STRIKE_PROBABILITY`, `#seedOrderDepositCents`, `#seedOrderRefugeCheck` (`lat.md/machinery-labor#Inputs and upkeep`).
- Correct catalog ids live under `src/farmbench/catalog/data/products/`: `seed-corn_early`, `fertilizer-n` / `fertilizer-p2o5` / `fertilizer-k2o`, `lime`, `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic`; shocks in `src/farmbench/catalog/data/supply-shocks/shocks.json`.

## What works now (verified, seed 1)

- `order_input` is registered (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`) and settles real state: cash drops, a `scheduled` delivery row is created with `id`, `dueDay`, `productId`, `quantity`, `unit`, `etaTick`, and cost/discount fields. Probe: `order_input({product:'seed-corn_early', quantity:100, units:'units'})` → `OK`, id `PO-000002`, `dueDay:2`, `amountCents:90`, `inventoryLotId:'L-PO-000002'`, `supplierId:'coop_standard'`.
- **F-02 FIXED — multiple same-day orders.** Probe: seed then `lime` in the same morning both return `OK`; notices are `["NOTICE-INPUT-ETA-0-1","NOTICE-INPUT-ETA-0-1-2"]` and the following `end_phase` succeeds. The id is deduplicated by `src/farmbench/core/ids.ts#uniqueNoticeId` at `src/farmbench/tools/registry/inputs.ts:268-269`, with a regression test `tests/unit/engine/tier0-notice-id.test.ts` (`agent-readiness/implementation-status.md` Three pass). The duplicate-notice invariant crash is gone across all builders, not just inputs.
- `get_observation().pendingInputs` tracks paid-but-undelivered orders (`src/farmbench/engine/observe.ts#buildObservation`), so the agent can correctly wait for seed before planting.
- Partial-fill, supplier-shock, and seed-deposit/refuge rules are unchanged and documented in `lat.md/machinery-labor#Inputs and upkeep`.

## What is broken or missing now

- **F-11 (Medium-High, still-open): product discovery is impossible via the market tool.** `get_input_market({})` returns `{available:0,discountCents:0}` (`src/farmbench/tools/registry/markets.ts:1476-1500`; probe-confirmed). The agent must guess catalog product ids; a wrong guess such as `fertilizer-urea` returns `UNKNOWN_ID`. See stage 1 for the exact fix.
- **F-10 / N-01 (Medium/High, still-open): drying is not signposted at sale.** A wet graded lot is rejected at spot with `ELEVATOR_REJECTED` whose `data` carries `moisturePct` and `severeMoistureGatePct` only (`src/farmbench/tools/registry/markets.ts:356-364`). The `manage_storage`/`dry_batch` recovery step is not named, so an agent that has just harvested wet grain is not told how to make it saleable (see stages 5 and 6).
- Ordering inputs is otherwise complete; no acquisition blocker remains.

## Exact fixes

1. **F-11** — catalog/inventory-backed `get_input_market` as specified in `stage-1-orientation.md`; keep a `quote_bulk_discount` helper for the old calculator.
2. **F-10** — Add `enablingTool:'manage_storage'`, `action:'dry_batch'`, and `targetMoisturePct` to the `ELEVATOR_REJECTED` data at `src/farmbench/tools/registry/markets.ts:358-364`, so a rejected sale is directly actionable.
3. **N-01** — Make the built-in scripted driver dry and haul before selling (see `stage-6-marketing.md` and `findings-and-fixes.md`, N-01).

## Evidence

Dispatcher probe `/tmp/opencode/probe-crops-crashes.ts` (F-02 block): two orders + `end_phase` OK, unique notice ids; probe `/tmp/opencode/probe-crops-discover.ts`: `get_input_market({})` → `{available:0,discountCents:0}`.
