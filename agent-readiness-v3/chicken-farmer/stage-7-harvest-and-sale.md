# Stage 7 — Harvest and sale

## Intended behavior

`lat.md/tool-catalog#Markets and logistics` says `sell_product` is livestock-only and normalizes accepted product aliases before settlement; `lat.md/livestock-systems#Movement, processing, and reportables` covers auction processing and finite processor slots; `lat.md/enterprise-economics#Chains and sale paths` covers grade-adjusted settlement. The relevant aliases are `eggs`, `spent-hens`, `meat-chicken`.

## What works now

- **Eggs:** `collect` mints an `egg` inventory lot; `sell_product({product:'eggs', qty:50})` returned `OK`, `priceCentsPerUnit: 320` per dozen, `revenueCents: 1383`, cash +1,379¢ on seed 1. Egg price is catalog-controlled (caller price marks are rejected with `INVALID_SALE` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:153-165`).
- **Shell quality reaches cash (CF-17 fixed).** `eggShellQualityMultiplier` (`registry-livestock-sales.ts:124-142`) averages shell quality across active laying batches and multiplies the catalog price into `productQualityMultiplier` (`:226-251`, reported at `:696-697`). Lighting/molt now have a sale-side payoff.
- **Spent hens / meat chickens:** `process_livestock` consumes head, checks sale gates and mints a catalog-priced lot. Seed-1 probe: 5 head → `PROC-H-001-0-1-2`, `valueCents: 750`, `grade: A`; `sell_product({product:'spent-hens', qty:5})` → `OK`, `revenueCents: 776`, cash +774¢ (CF-6 fixed).
- **Processor sales settle correctly (CF-3 fixed).** `send_to_processing({species:'layer', headCount:10})` → `OK`, `basePayoutCents: 1500` (10 × 150¢ `spent-hens` rate), welfare-adjusted `payoutCents: 1551`, booked as a 14-day receivable `PROC-0-1-1` due day 15. Broilers use the weight-graded `meat-chicken` formula; the cull-cow exploit is gone (`src/farmbench/tools/registry/markets.ts:1470-1507`).
- **Processor slots are enforced (CF-16 fixed).** `send_to_processing` calls `processorDeliverySlots` with `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` and the day's usage (`markets.ts:1438-1469`; engine at `src/farmbench/engine/livestock-processing.ts:24,213`), returning `NO_DELIVERY_SLOT` when capacity is exhausted. A too-large call was rejected in the probe (head exceeded inventory in that case; the slot branch is present in code).
- Withdrawal and quarantine gates apply to both processing paths (stage 5), and `food-safety` residue tests run on `sell_product` (CF-4 fixed).

## What is broken or missing now

- **CF-18 sale-side consequence:** with no `laying` batch for 147 days, the registered flock has no eggs to sell and no shell-quality grade to improve, so all sale levers stay dormant for the first third of the year.
- Poultry products have no auction channel: `sell_product` only accepts `channel: 'auction'` for `honey_extracted` (`registry-livestock-sales.ts:172-208`). `lat.md/livestock-systems#Movement, processing, and reportables` describes auction pricing in the engine, but the public poultry path is spot sale plus `send_to_processing`. This is a scope-limited gap, not a broken tool.
- `manage_livestock({action:'processor_queue'})` is a read-only view (`src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`); scheduling is through `send_to_processing` only.

## Exact fixes

- Fix CF-18 so eggs and shell-quality pricing become reachable from day 1 on a registered flock.
- If egg auction paths are wanted, add a `channel` branch for `eggs` in `sellLivestockProduct` analogous to the honey branch (`registry-livestock-sales.ts:172-208`) and price it through an egg-specific auction helper; otherwise document spot-only poultry sales.
- Keep the per-head payout and slot-cap regression tests; do not reintroduce caller-supplied prices or unlimited daily processor head.
