# Gate 9 — Settled and durable (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; replay and year-boundary rows at 365/730 days.

Required proof: *seed, N, hive, fuel, drying, inventory, receivables, liabilities and NAV post once and survive replay/year rollover.*

**Verdict: PASS with one unreachable leg (source-verified).** Each cash and inventory leg I traced is single-posted or idempotent, and state survives the year boundary. The on-farm drying leg cannot post because the batch cannot run for an `lb` lot (F1); elevator drying at sale does post.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `fertilise_field`, `manage_bees`/apiary contracts, `harvest_field`, `sell_spot`, `manage_storage`. |
| Registration and availability predicate | as Gate 1. |
| Handler | scheduler completion + tool handlers. |
| Engine mutation | `scheduler/index.ts` seed settlement; `applyPlantCompletion`; `applyHarvestCompletion`; `sellSpotLot`; `postLedgerEntry`. |
| Scheduler/Night caller | `runScheduler` binds and completes; market-system Night posts storage/heating losses. |
| Persisted state | `ledger.postings`, `finance.cashCents`, inventory lots, `finance.debtCents`, `termLoans`, obligations, contract records, work-order `status`/`seedSettled`. |
| Observation/alert | NAV breakdown (`get_nav_breakdown`), balance sheet, cash-flow statement, trial balance. |
| Recovery action | n/a (settlement). |
| Buyer/disposal gate | settlement gates from Gate 8. |
| Ledger/NAV settlement | `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants` (ledger cash equals finance cash). |
| Exact source symbols | `scheduler/index.ts:1440-1500` (`seedSettled`), `crop-completion-harvest.ts#postHarvestLedger` (475), `markets.ts#sellSpotLot` (932), `ledger.ts#postLedgerEntry`, `apiary-booking-fee.ts#pollinationDepositOnceKey` / `#pollinationDepositRefundOnceKey` / `#pollinationSettlementOnceKey`, `scoring.ts#computeNav` (1032), `scoring.ts#collectRawSums` (766), `invariants.ts` uniqueness sweep (1356, 1510). |
| Evidence class | source-verified. |

Per-leg durability:

| Leg | Once-only mechanism | Replay / year-boundary result |
|---|---|---|
| Seed | order `effectData.seedSettled = true` after the debit | A retry skips the debit; the order id is the key |
| Nitrogen / fertilizer | Purchase and application postings behind the tool's order/once keys; soil pools mutate once per completed order | Soil export at harvest is capped by the available pool |
| Hive | Deposit, refund and final settlement each behind an offer-identity once key; `pollinationDepositPostedCents` reads the journal back | A re-entered contract cannot post twice |
| Fuel / wear | Scheduler posts per completed work order | A completed order is not dispatched again |
| Drying | `dryerBatchOnceKey` / `dryerBatchFeeOnceKey` for on-farm batches; elevator drying fee inside the spot settlement | On-farm leg unreachable for `lb` (F1); sale-side drying fee posts once in the sale |
| Inventory | Lot minted with id `L-<order.id>`; sale consumes it | Duplicate ids rejected by the invariant uniqueness sweep; a second sale finds no lot |
| Receivables | Deferred sale posts to `receivables`; contract settlement collects | Survives rollover as an account balance |
| Liabilities | `finance.debtCents`, term loans and obligations | Deducted in NAV; survive rollover |
| NAV | `computeNav` sums cash + inventory + growing + machinery + structures + livestock + apiary + land + receivables − debt/obligations | No rollover reset |

Duplicate-completion guard: `scheduler/index.ts` skips orders already `complete` (line 156) and zone commits are idempotent (`commitZone`); `invokeBatch` gives each call atomicity with no batch rollback, so an accepted call's effects are exactly once. There is no separate once-key on the harvest cash postings, so the guarantee rests on the order-status guard plus unique lot ids; that is a structural guard, not a probed one.

Persistence: the ledger, finance, inventory, contracts and stand history are plain `FarmState` fields; `assertStateInvariants` runs on every validated tick and persisted read, so a duplicate lot or an unbalanced ledger fails at the boundary instead of silently doubling NAV.

Capacity-read caveat (SF-1b): settlement legs are once-only, but the *reads* of bushel-bin occupancy are not unit-aware. `storage-logistics.ts#storedQuantityInStructure` sums a pound lot's quantity as bushels, so after storing sunflower the bin's reported occupancy is 30× its booked bushel-equivalent. This does not post cash or change NAV; it blocks `prep_bin`, `move`, `dry_batch` destinations and the harvest `BIN_FULL` gate.
