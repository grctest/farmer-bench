# Stage 6 - Default-run probe

Question: in the default run, does `sell_spot` silently settle direct and skip delivery entirely?

**Verdict: YES.** On a plain `--seed 1` run the sale settles direct and the result reports `deliveryEnforcementEnabled: false`, even though the run-level authority reports true and a sibling tool reports true on the same state.

## What works

- **source-verified** The direct settlement is a complete, ledger-balanced sale: quote, grade, standing, friction and lot consumption all run (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:390-977`).
- **source-verified** The run-level authority is true for this run: `configId === 'standard'` (`src/farmbench/engine/market-system.ts:278`; `src/farmbench/engine/scenario.ts:769`).
- **source-verified** A caller can still force enforcement by passing `enforceDelivery: true`, which bypasses the private guard (`markets-tool-sell-spot.ts:288-293`) - but that key is absent from the provider schema (stage 3).
- **runtime-probed** Forced call: `sell_spot {enforceDelivery:true}` -> `DELIVERY_REQUIRED`, cash delta 0, lot untouched.

## What is broken or missing

- **runtime-probed** Default sale, seed 1, evening, 100 bu corn lot, sell 10:
  - `deliveryEnforcementEnabled(state)` -> `true`
  - `sell_spot` -> `OK`, `data.deliveryEnforcementEnabled: false`, `netRevenueCents: 4589`, `frictionCents: 11`, cash +4,589, lot 100 -> 90.
  No booking, no truck, no elevator visit, no receiving-window check.
- **runtime-probed** Same state (no `elevator` seam), the two tools disagree:
  - `sell_spot {lotId:'L-SPLIT-A', quantity:10}` -> `OK`, enforcement echo **false**, net 4,589
  - `settle_elevator {lotId:'L-SPLIT-B', quantityBu:10}` -> `OK`, enforcement echo **true**, net 4,610
- **runtime-probed** `scheduleHaul: true` is silently dropped in the default run: result `OK`, `ignoredArgs` absent, `scheduled` 0, `workOrders` 0, cash +4,589.
- **source-verified** The private guard's only missing case is the run-level `standard` branch (`markets-tool-sell-spot.ts:86-100` vs `market-system.ts:269-300`); `hasDeliveryInfrastructure` is also history-dependent because it returns true once `state.elevator` exists after any haul or settlement (`crop-haul.ts:684-686`, `elevator.ts:1237-1255`).

## Docs anchors

`lat.md/events-markets.md:13` (market prices are state-derived, not caller input), `lat.md/marketing-channels.md:7` (the channel contract for spot sales).

## Probe

```
createRun({seed:'1'}) -> configId 'standard', state.elevator undefined
deliveryEnforcementEnabled(state) -> true

sell_spot {crop:'corn', lotId:'L-PROBE-CORN', quantity:10}
  -> OK {deliveryEnforcementEnabled:false, netRevenueCents:4589}
     cash +4589, inventory 100 -> 90

sell_spot {..., scheduleHaul:true}
  -> OK, ignoredArgs undefined, scheduled 0, workOrders 0, cash +4589

sell_spot {..., enforceDelivery:true}
  -> DELIVERY_REQUIRED, cash delta 0
```

## Fix

Remove the `hasDeliveryInfrastructure` guard (or add the `standard` case and make it delegate to `deliveryEnforcementEnabled`), echo dropped `scheduleHaul`/`truckId` in `ignoredArgs`, and report the run-level value in `data.deliveryEnforcementEnabled` instead of the local decision.
