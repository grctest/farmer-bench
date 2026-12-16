# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that binding holds, or is it cosmetic?

## What works

- **source-verified** the binding decision is persisted in the order (`machineId`,
  `operatorId`, `status`, `seedSettled`) and the consumption marker is in farm state, so a run
  store records both.
- **source-verified** `assertCoverageInvariants` and the state invariants validate order shape
  at the Night close (work-orders.ts:1449; invariants.ts:825).
- **source-verified** capacity is re-derived from state each call (no cached slot count), so a
  replay with the same seed reproduces the same binding decisions.

## Gaps

- **Confirmed suspected seam:** cancelling a bound plant order before the field effect lands
  reverses neither the consumed seed lot nor the posted ledger entry. `cancelWorkOrder`
  (work-orders.ts:865) only releases machine/operator; the auto-cancel paths
  (`scheduler/index.ts:2364` stale paused, `:2412` overdue window) and the agent cancel action
  never touch inventory or the `seed` ledger. The marker `inputMarketSeedConsumption.workOrderIds`
  still lists the cancelled id, so the seed cannot even be re-consumed under that id.
- No committed test covers cancel-after-binding seed restoration.

## Fix

- On cancel/fail of an order with `seedSettled`, restore the consumed lots and post the reversing entry with `postOnceKeyedLedgerEntry` under key `seed:plant:<orderId>`, then drop the id from `inputMarketSeedConsumption.workOrderIds`. Add a test asserting inventory and cash are unchanged after create-then-cancel.
