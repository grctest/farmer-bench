# Stage 7 — Bound path

Question: does an activated order deduct seed exactly once at the right moment?

## What works

- **source-verified** the planting tool consumes seed only for a bound order
  (registry-work-order-planting.ts:1598-1620) through
  `engine/input-market.ts#consumeSeedInventoryForPlantOrder` (:1489), which:
  - re-checks availability (`requireSeedInventoryForPlantOrder`),
  - records `workOrderIds` in `extendedSystems.inputMarketSeedConsumption`, and
  - returns `ALREADY_CONSUMED` for a second attempt with the same work-order id.
- **source-verified** the ledger entry is posted once in `postPlantingSeedExpense`
  (registry-work-order-planting.ts:526-560), debiting `seed` and crediting `inventory` (or cash
  on the provisional path).
- **source-verified** the scheduler path shares the same consume function and posts its own
  balanced `seed`/`inventory|cash` entry only when `seedSettled !== true`
  (scheduler/index.ts:1449-1510), then stamps `seedSettled: true`.

## Gaps

- The consumption marker is keyed by work-order id, not by a seed-lot/ledger reversal key; there
  is no path that reverses it (see stage 8 and F1).

## Fix

- Record the consumed lot ids and ledger amount on the order (`seedConsumption: { lotId, quantity, valueCents, ledgerKey }`) so cancellation can reverse exactly.
