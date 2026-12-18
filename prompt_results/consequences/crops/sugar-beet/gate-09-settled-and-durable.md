# Gate 9 — Settled and durable (sugar_beet)

Verdict: **Partial.** Sale, contract and protection postings are order- or state-keyed and survive
rollover, but the root Night decay has no replay stamp and no ledger counterpart, and the haul path
settles a tonne lot on a bushel basis.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `harvest_field`, `sell_spot`, `sign_marketing_contract`, `manage_storage` | source-verified |
| Registration/availability predicate | standard registry; `manage_storage`/`store_root_crop` orders 25/26.5 | source-verified |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; `markets-tool-sell-spot.ts`; `marketing-contracts.ts`; `storage.ts` | source-verified |
| Engine mutation | Lot mint/consume, contract status, `storageQuality`, ledger postings | source-verified |
| Scheduler/Night caller | Scheduler harvest completion; Night agronomy decay; Night `settleDueForwardContracts` | source-verified |
| Persisted state | `ledger`, `inventory`, `market.contracts`, `harvestSummaries`, `extendedSystems.elevator.settlements` | source-verified |
| Observation/alert | Harvest summary via `manage_harvest status`; contract settlement notices; clamp alerts | source-verified |
| Recovery action | Re-file nothing; replays are meant to be no-ops | source-verified |
| Buyer/disposal gate | Spot, forward and donation posting paths | source-verified |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `forcedLiquidationNav`; `scoreFarmRun` | source-verified |
| Exact source symbol | `harvest.ts#harvestToInventory`; `harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `crop-haul.ts#haulReceiptLotId`, `#hasHaulReceipt`; `logistics.ts#elevatorSettlementTicketId`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav` | source-verified |

## Durable and single-shot (source-verified)

- The harvested lot id is `L-<order.id>`, and `HarvestSummaryRecord` is keyed `fieldId:cropId:yearIndex`:
  a replayed completion returns the series unchanged; a different completion for the same crop-year
  aggregates. `assertHarvestSummaryState` rejects duplicate keys, unknown fields, out-of-order years,
  >4 retained years and a non-reconciling `netCents`.
- Haul receipts use `L-<order.id>-ELEV` and `hasHaulReceipt` blocks reposting; elevator settlements are
  keyed by a state-derived `ticketId` and a retry returns `ALREADY_SETTLED`.
- Forward contracts flip out of `open` in the same pass; a second settlement pass skips them.
- Rollover carries the ledger, lots, contracts and receivables unchanged (Gate 5).

## Durability defects

- **No replay stamp on root decay.** `advanceStoredCropQuality` has no `lastDecayOrdinal` for root
  lots (flowers have `lastFlowerDecayOrdinal`). Re-running the same Night tick on the mutated state
  applies the sugar/tare/quantity decay a second time with the same `elapsed`; the step is the
  same absolute amount but lands on an already reduced value, so the relative loss is larger and
  the pass is not idempotent.
- **No ledger counterpart.** Root decay and frost exposure write down `lot.valueCents` directly.
  Unlike the grain Night shrink, which posts a `storage` loss, the root pass posts nothing; the
  physical inventory NAV and the ledger's inventory/seed accounts diverge.
- **Unit-confused haul settlement.** `sell_spot` can schedule a haul for a tonne lot through
  `scheduleHaulBooking`; `applyHaulWorkOrder` has no unit gate and moves the tonnes as "bushels",
  while `haul_load` itself refuses the same lot. `settle_elevator` then prices the lot against the
  bushel-denominated `sugar_beet` market quote. Freight is also sized from bushel truckloads, so a
  tonne cargo is undercharged.
- **Protection is not a durable one-shot.** The paid `protected` stamp can be overwritten by a later
  `store_root_crop` clamp-condition argument and charged again (Gate 7).

Gate 9 is **Partial**.
