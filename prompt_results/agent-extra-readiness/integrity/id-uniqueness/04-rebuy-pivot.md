# Stage 4 - Re-buy pivot

Re-buy livestock and machines so array lengths are reused and new ids are minted.

## What works

- Some allocators are pivot-safe by construction:
  - Work orders: `workOrderIdSequence` is persisted and the hub requires it to be at or ahead of the highest live id (`invariants.ts:1310-1316`, `work-orders.ts:33`).
  - Apiary colonies: `apiaryColonyHighWater` is persisted and checked against live `B-<n>` ids (`apiary-gates.ts:58`, `invariants-livestock.ts:437-447`).
  - Equipment-purchase / loan sequence: `programsState.funds.equipment_purchase_seq` is a persisted high-water (`machinery.ts:222-244`), and the comment at `machinery.ts:246` explicitly says "machine id alone is reused after a sale".
  - Fired workers stay in `state.labour.workers` with `employed: false` (`labor.ts:1088-1105`), so worker ids are not recycled.
- `buy_machine` refuses an id that already exists (`machinery.ts:976-978`).

## What is broken

- `I-01` (Medium): `nextMachineId` returns `M-${nextSequenceNumber('machine', machines)}` over the **live** list (`machinery.ts:291-298`). Sell the highest machine and the next purchase mints the same id. Its own comment ("so selling cannot reuse one") contradicts `machinery.ts:246`. Stale references then alias the new machine:
  - terminal work orders keep the old `machineId` (no existence check in `assertWorkOrders`, `invariants.ts:835-964`);
  - `herd.tankMachineId` is never resolved against `state.machinery`;
  - sprayer-hygiene records persist per machine id;
  - `cancel_order` on the re-bought machine calls `findEquipmentLoan(state, machineId)` (`machinery.ts:1357`, matching by prefix at `:354-358`) and can reverse the **old** machine's term loan, crediting cash.
- `I-02` (Medium): `nextFieldId` re-mints a sold field id (`land-auctions.ts:42-49`, `leases.ts:274-282`), aliasing terminal work orders, scheduled items and lease/history references that carry the old field id.
- Herd ids: `createId('herd', nextSequenceNumber('herd', state.livestock))` (`registry-livestock-sales.ts:2235`) also recycles when the highest herd is sold; processing/task records keyed by herd id can alias.

## Exact fix

Persist a high-water sequence per global namespace (`machineIdSequence`, `fieldIdSequence`, `herdIdSequence`) in state and allocate with `nextSequenceAfter(prefix, taken, highWater)`; validate it in the hub like `workOrderIdSequence`. Alternatively, refuse re-buy when any stale reference to the id exists, and clear references on sale. Add hub resolution for `tankMachineId`, terminal work-order machine bindings and hygiene rows.

## Verdict

Broken for machines, fields and herds; correct for work orders, apiary colonies, equipment loans and workers.
