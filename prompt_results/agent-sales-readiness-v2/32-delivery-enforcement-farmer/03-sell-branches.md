# Stage 3 - Sell branches

Question: do the `sell_spot` `DELIVERY_REQUIRED` and `DEFERRED` branches in `markets-tool-sell-spot.ts` both exist and route correctly?

**Verdict: PARTIAL.** `DELIVERY_REQUIRED` exists and routes correctly when enforcement is active. There is no separate "DEFERRED" sale branch: the non-enforced case is the default settlement path, and `DELIVERY_DEFERRED` is a queue-throughput refusal inside settlement. Both are gated by the same local flag, which is false in the default run.

## What works

- **source-verified** `DELIVERY_REQUIRED` branch (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:342-360`): when `enforceDelivery`, a preflight lot exists and it is not at the elevator/destination, the tool refuses with `enablingTool: 'haul_load'` and an explicit reason. It returns the unchanged state.
- **source-verified** `scheduleHaul` branch (`:362-390`): with `scheduleHaul: true`, `schedule_haul: true` or a truck id, it calls `scheduleHaulBooking`, returns `DELIVERY_SCHEDULED` (booking + haul work order) and does not settle the grain.
- **source-verified** Queue-deferral branch (`:723-753`): when enforcement is on and the receiving queue cannot unload the offered bushels, it returns `DELIVERY_DEFERRED` with `queuedBu`, `deferredBu` and `queueWaitHours` before any cash moves. The code is registered (`src/farmbench/tools/tool-codes.ts:207`).
- **source-verified** With enforcement on and the lot already at the elevator/destination (`:338-341`), the sale settles the graded lot through `sellSpotLot` (`:757-785`) rather than re-picking a lot by product.
- **runtime-probed** Staged elevator, undelivered lot: `DELIVERY_REQUIRED`, cash delta 0, lot quantity unchanged (100). `scheduleHaul: true`: `DELIVERY_SCHEDULED` with booking `DELIVERY-1` and work order `WO-001` (status proposed), cash delta 0.

## What is broken or missing

- **source-verified** There is no branch literally representing a "deferred spot sale" alternative to `DELIVERY_REQUIRED`. The non-enforced case simply falls through to settlement. If the design intends an explicit deferred/direct branch, it is not named or reported as one - the result only carries `deliveryEnforcementEnabled`.
- **source-verified** Both branches are gated by `enforceDelivery` (`:288-293`), which is false in the default run because of the private infrastructure check (stage 2). Neither branch is evaluated in a plain `--seed 1` sale.
- **source-verified** `scheduleHaul` and `truckId` are silently ignored when enforcement is off: the result carries no `ignoredArgs` entry (`:859-864` only records `enforceDelivery: false`). This violates the documented ignored-argument policy (`lat.md/tool-domains.md:57-61`: every declared argument is honoured, echoed or rejected).
- **source-verified** The provider-facing schema for `sell_spot` omits `lotId`, `lot_id`, `quantity`, `qty`, `scheduleHaul`, `schedule_haul`, `truckId`, `enforceDelivery`, `signalRef`, `deliveryDay` and `destination`. `fallbackInputSchema` narrows mutation tools to keys whose words appear in the description via `mutationToolArgKeys` (`src/farmbench/tools/registry.ts:392-413`, `:435-465`), and the `sell_spot` description names none of them. The generated table does contain them (`src/farmbench/tools/input-schema-fallbacks.json`, `sell_spot` row), but they never reach the model schema. Dispatch still accepts them because mutation tools validate against the whole markets domain schema (`registry.ts:876-903`), so the gap is invisible to raw callers and fatal to schema-bound ones.
- **runtime-probed** `findTool('sell_spot').inputSchema.properties` = `action, cancelFeeCents, crop, cropLoadPct, crop_id, crops, dryingTempC, feeCentsPerUnit, maturityMoisturePct, moisturePct, neighbouringCrop, shrinkPct, soilMoistureMm, spotCheck, verb, dry_run`. A schema-bound model cannot name a lot or a quantity; the handler defaults quantity to 0 and `sellSpotLot`/`assertSaleAmounts` rejects it.

## Docs anchors

`lat.md/marketing-channels.md:7` (spot, direct and elevator sales are described as settling at delivery), `lat.md/events-markets.md:13` (`sell_spot` settles the graded lot through `sellSpotLot`), `lat.md/tool-domains.md:57-61` (the ignored-argument policy).

## Probe

```
default run, evening:
sell_spot {crop:'corn', lotId:'L-PROBE-CORN', quantity:10, scheduleHaul:true}
  -> OK, deliveryEnforcementEnabled:false, ignoredArgs:undefined,
     scheduled:0, workOrders:0, cash +4589
staged elevator:
sell_spot {crop:'corn', lotId:'L-PROBE-CORN', quantity:10}
  -> DELIVERY_REQUIRED {enablingTool:'haul_load', ...}
sell_spot {..., scheduleHaul:true}
  -> DELIVERY_SCHEDULED {bookingId:'DELIVERY-1', id:'WO-001', status:'proposed'}, cash delta 0
```

## Fix

1. Gate on `effectiveDeliveryEnforcement` (one authority) and echo `scheduleHaul`/`truckId` in `ignoredArgs` when they cannot be honoured.
2. Add `sell_spot` to the projected required/handler surface (or give it a hand-written schema) so `lotId`, `quantity`, `scheduleHaul`, `enforceDelivery` and `truckId` are model-visible.
3. If a deferred sale path is intended, give it its own code and document it; otherwise stop calling the direct path "deferred" in the audit vocabulary.
