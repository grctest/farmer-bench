# Stage 4 — Roll

Question: does `roll_forward_contract` change contract state and pay the published roll fee?

## What works

- **source-verified** `roll_forward_contract` (`advanced-systems.ts:1385`) finds an open contract, refuses when nothing remains, computes the outcome, charges the fee to cash, validates the new delivery day, and persists `priceCentsPerUnit`, `deliveryDay`, `deliveryYearIndex` on the contract (`:1425-1525`).
- **source-verified** A priced HTA cannot be re-priced by a roll: `htaPriceLocked` keeps the locked price (`:1430-1440`).
- **source-verified** The result discloses `spreadSettled: false`, `unrealizedSpreadCents` and `realizedCents: -fee`, so the agent is not misled into thinking the spread was paid.

## What is broken

- **source-verified** The roll re-prices a non-HTA contract to the current spot (`rollPriceCents =
  spotPriceCents`), silently changing the contract's price basis; the `priceDeltaCents` is only a
  projection. There is no confirmation or cap beyond the fee.
- **source-verified** A roll does not check the buyer's capacity or delivery slot for the new day.

Fix: require the new delivery slot/day capacity check and disclose the re-pricing explicitly.
