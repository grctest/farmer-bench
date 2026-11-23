# Stage 7 — Settlement path

The agent needs to call the specialty settlement tool and observe cash, receivables, NAV or buyer standing change according to the gate outcome. The core path is real: a graded, engine-priced lot is consumed once, a balanced ledger entry moves cash, the contract records the settled lot, and a double settle is rejected. Buyer standing and delivery penalties, however, are not part of this path, and slot reservation is notice-only.

## What works

- `settle_specialty_contract` requires a `lotId`, validates quantity against `lot.quantity` with `quantity = Math.min(requested, lot.quantity)` (`src/farmbench/tools/registry/markets-specialty.ts:613-640`), and consumes that exact amount via `consumeInventoryQuantity` before posting (`:949-957`). An over-cap quantity cannot mint cash; `src/farmbench/validity/engine-exploits.ts:125-140` proves settlement without a lot returns `UNKNOWN_LOT` with no cash movement.
- Cash is real and balanced: `postSpecialtySettlement` posts `cash` debit / `crop_sales` credit and sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`markets-specialty.ts:1051-1086`); `tests/unit/tools/wave-b-premiums.test.ts:170-171,215-216,341-344` asserts the cash delta equals `payableCents` and the ledger stays balanced. Cash is a scored NAV asset (`src/farmbench/engine/scoring.ts#computeNav`, [[lat.md/scoring#NAV and outcomes]]).
- Work-order binding is real: a `plant_crop` effect carries `seedLotId` (`src/farmbench/tools/registry-work-order-planting.ts:586`), and `seedChainForLot` walks `harvest_crop` → `plant_crop` work orders plus inventory seed lots to rebuild the identity (`markets-specialty.ts:159-199`). Seed-SKU approval is checked at planting against the signed programme (`registry-work-order-planting.ts:497-519`), and protected-crop tool schemas expose `quantityBu` and `priceCentsPerBu` (`src/farmbench/tools/input-schema-fallbacks.ts:230-234`).
- Contract binding is real: `MISSING_DOCUMENT`, `ALREADY_SETTLED`, `UNKNOWN_CONTRACT` rejections guard the bound sale (`markets-specialty.ts:641-683`), and `postSpecialtySettlement` appends the lot id to `contract.settledLotIds` (`:1146-1167`).
- Grade reaches price through `settledLotPriceCents` (`market-sale-paths.ts:109-192`, `GRADE_DISCOUNTS` at `:22-37`) because `lot.grade` is passed as the grade input (`markets-specialty.ts:773`); caller `priceCentsPerUnit` is ignored (`:735,777-779`).

## What is broken or missing for an AI agent

- **F-06 — buyer standing never enters the specialty payout.** `settledLotPriceCents` accepts `counterpartyScore` and `deliveryMissPenaltyCents` and applies them via `reputationPriceMultiplier` (`market-sale-paths.ts:81-84,123-135`), but the specialty call at `markets-specialty.ts:744-775` omits both fields. By contrast the elevator/logistics path passes them (`src/farmbench/tools/registry/logistics.ts:628,761-762,972`) and direct sales pass `counterpartyScore` (`src/farmbench/tools/registry/market-channels.ts:530-531`). The programme text warns "Missed windows lose the basis and cost counterparty standing" (`specialty-contracts.ts:527`), but `postSpecialtySettlement` only increments slot usage counters under `state.extendedSystems.marketSalePaths.directSales` (`markets-specialty.ts:1099-1122`) and never writes standing or a cash penalty ([[lat.md/marketing-channels#Forward contracts and collections]]).
- `reserveProcessorSlot` creates a `scheduled` delivery item and a `reserved:<buyer>:<slot>` count with `amountCents: null` (`markets-specialty.ts:999-1043`); this is a notice/intent record, not a receivable. No `settleDueCollections` hook is connected to specialty lots (`src/farmbench/engine/marketing-contracts.ts:81,654`), so deferred-pay specialty sales do not exist.
- `recipient` standing and `deliveryWindowStandingDelta` are live elsewhere (`src/farmbench/engine/market-system.ts:554,600`; `src/farmbench/engine/direct-channels.ts:78-87`), but there is no specialty caller, so the persona's buyer-standing channel is inert ([[lat.md/events-markets#Markets and prices]]).
- `contractSettlementCents` accepts an unbounded caller `discountCents` (`markets-specialty.ts:783`), which changes the reported `settlementCents` even though `ipPayableCents` shields cash for passing lots (stage 4). No validation bounds it.

## How to fix

- Pass `counterpartyScore` from buyer standing and `deliveryMissPenaltyCents` from `deliveryMissPenaltyCents(...)` into `settledLotPriceCents` at `markets-specialty.ts:744-775`, mirroring `registry/logistics.ts:761-762`; update the buyer standing record on a missed `deliverySlot` instead of only incrementing slot usage.
- Route reserved specialty deliveries through `settleDueCollections` with a real receivable so the `scheduled` item settles to cash/NAV rather than expiring as a notice ([[lat.md/finance#Night settlement]]).
- Bound `discountCents` to a catalogue band and reject out-of-band caller discounts with `VALIDATION_ERROR`.

## Evidence

Source-verified: `markets-specialty.ts:159-199,613-683,735-779,949-957,999-1043,1051-1086,1099-1122,1146-1167`; `market-sale-paths.ts:81-84,109-135`; `logistics.ts:628,761-762,972`; `market-channels.ts:530-531`; `marketing-contracts.ts:81,654`; `market-system.ts:554,600`; `direct-channels.ts:78-87`; `engine-exploits.ts:125-140`; `wave-b-premiums.test.ts:170-171,341-344`; `registry-work-order-planting.ts:586`. Probe limitation: F-12. [[lat.md/scoring#NAV and outcomes]] [[lat.md/finance#Ledger]]
