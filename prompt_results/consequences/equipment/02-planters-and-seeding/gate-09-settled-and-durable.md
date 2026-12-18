# Gate 9 - Settled and durable

Do seed, fuel, repair, labor, crop inventory, receivables, liabilities and NAV post once and
survive snapshots/replay/year rollover?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `calibrate_equipment`, `clean_implement`, `repair_machine`, `sell_machine`, `settle_machine_auction`, `relist_machine_auction` **[source-verified]** |
| Registration/availability predicate | phase and tool gates; replay markers on `programsState.applications` for purchases |
| Handler | planting/work-order, machinery logistics, repair, auction handlers |
| Engine mutation | ledger postings, inventory draw, machine removal, listing status, seed-consumption marker |
| Scheduler/Night caller | `engine/scheduler/index.ts#createSchedulerSystem`; `engine/machinery-system.ts`; `engine/finance-system.ts#createFinanceSystem` |
| Persisted state | ledger postings, `finance.cashCents`, inventory, `inputMarketSeedConsumption.workOrderIds`, repair once keys, listing status/realised price/relist cost |
| Observation/alert | postings, receipts, `ALREADY_SETTLED`/`AUCTION_CLOSED`/`NEEDS_RELIST` refusals |
| Recovery action | re-read journal; relist; repair; recalibrate |
| Buyer/disposal gate | sale/auction settlement |
| Ledger/NAV settlement | `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav`; snapshots through `persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Exact source symbol | `engine/input-market.ts#consumeSeedInventoryForPlantOrder`; `engine/machinery.ts#repairLedgerOnceKey`; `tools/registry/machinery-auction.ts#auctionToolEntries` |
| Evidence class | source-verified |

## Once-only ledger

| Settlement | Guard | Repeat behavior |
|---|---|---|
| Seed expense | `inputMarketSeedConsumption.workOrderIds` per work order | `ALREADY_CONSUMED`, no second draw |
| Repair cash/parts | `repairLedgerOnceKey(machineId, job:condition:gain)` checked before writes | `ALREADY_SETTLED` |
| Auction sale | listing status `sold` | `AUCTION_CLOSED`; asset removed |
| Failed auction fee | `relistCostCents` stamp on the `not_sold` listing | relist charges nothing |
| Fire loss / cleanup | per-fire once keys | one posting per fire |
| Machine-spill cleanup | `spill-cleanup:<machine>:<onsetTick>` once key | once - but no producer creates a spill |
| Calibration labour | no ledger once key; hired hand hours accrued per call | repeating the same-day calibration accrues hours again |
| Implement cleaning | **no once key** | repeating the same-day clean posts another 2,500c and rewrites the same stamps |

## Gate-specific proof

- Every ledger posting is balanced through `postLedgerEntry`; the dispatcher commits the
  handler's replacement state only after validation, and snapshots re-verify the state hash
  on read.
- Seed is drawn exactly once per work order even under duplicate activation, because the
  gate is checked before the draw and the marker is written with it.
- Auction settlement is one-way (`open/relisted -> sold` or `not_sold`), so a replay cannot
  post the sale twice.
- The durable defects are `clean_implement` (repeatable charge with no state change beyond
  re-stamping an already-clean machine) and calibration owner hours (not recorded at all) or
  hired hours (accrued on every repeat).

**Verdict: Partially functional.** Core money paths are once-keyed and snapshot-durable;
cleaning and repeat calibration are not.
