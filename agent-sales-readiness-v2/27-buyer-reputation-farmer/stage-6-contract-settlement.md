# Stage 6 — Contract settlement

Deferred-pay settlement now enforces the published default haircut and consequences. `settleDueForwardContracts` runs on the evening tick in the canonical 1460-tick order, reads the default marker, pays `receivableCents − haircut`, books the haircut to marketing, applies a −25 standing hit, blacklists the buyer, emits notices and calls `recordDefaultReputation`.

## What works

- Due-payment selection: `type === 'deferred_pay'`, positive `receivableCents` and payment day reached, evaluated only in the evening phase (`marketing-contracts.ts:722-734`).
- Marker read and haircut: `:737-743` uses `BUYER_DEFAULT_HAIRCUT_PCT` (0.5); the balanced ledger debits cash for the paid amount and marketing for the haircut and credits receivables (`:744-771`). [[lat.md/finance#Ledger]]
- Default block: notice `BUYER_DEFAULT`, standing −25, `blacklistedBuyers` push, `defaults + 1`, optional 30-day collection booking and `recordDefaultReputation` (`:795-901`).
- Successful delivery settlement reads reputation from persisted state (`:936-940`) and closes the loop with `recordSaleReputation` (`:1215`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- The cascade fires only when the marker was written by a prior seller shortfall (`:1173-1199`); there is no producer from genuine buyer non-payment, so a buyer that simply fails to pay still receives 100% unless a shortfall was recorded first. (F-08)
- `settleDueCollections` (`:269`) is called at `:903` but the collection rows are normally absent because recovery is 0 (`:810-814`), so no delayed cash arrives. (F-08)
- The reputation score used at settlement is the contract buyer's record, while `sell_spot`/`sell_direct` use elevator/standing values; the persona cannot trace a single score across the season. (F-04, F-07)

## How to fix

1. Derive the default marker from an overdue `deferred_pay` receivable at the evening tick, not only from a seller shortfall.
2. Give `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` a documented non-zero calibrated value and verify the 30-day collection posts cash.
3. Use one buyer key/score at every settlement site and assert it in a seeded test.

## Evidence

`marketing-contracts.ts:269,722-771,795-901,903,936-940,1173-1215`; `reputation.ts:154-176`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `engine/market-system.ts` forward settlement wiring. Probe unavailable (EIO).
