# Stage 2 — Collection

The question: does `settleDueCollections` post a reduced receipt when a buyer defaults? **No.** The function posts the full scheduled amount to cash and is reachable only from inside the buyer-default branch that a real run cannot enter. It is a genuine, balanced ledger posting — but in a normal season it sees no due items and returns state unchanged.

## What works

- `settleDueCollections` (`src/farmbench/engine/marketing-contracts.ts:81-129`) is a real mutator: it is evening-gated (`:85`), selects due `kind:'collection'` items (`:86-93`), posts a balanced `cash` debit / `marketing` credit through `postLedgerEntry` (`:98-106`), refreshes `finance.cashCents` from the ledger balance (`:107-113`), removes the scheduled item (`:114`) and emits a `COLLECTION_RECEIVED` notice (`:115-125`). [[lat.md/finance#Ledger]]
- It is on the live path in principle: its only production caller is `settleDueForwardContracts` at `marketing-contracts.ts:654`, which is invoked each phase by the markets tick (`src/farmbench/engine/market-system.ts:24,184`; [[lat.md/simulation#Tick ordering]]).
- When a deferred-pay contract settles without a default, the receivable is credited to `receivables` by `sellSpotLot` (`marketing-contracts.ts:788-799,807-809`) and later paid out with a balanced cash debit / receivables credit (`:512-539`), refreshing cash from the ledger (`:542-545`). That cash/receivable path is real and observable.
- `buyerDefaultKey` scheduling creates well-formed collection items with `kind:'collection'`, `amountCents`, `dueDay`, `dueYearIndex` and `productId` (`marketing-contracts.ts:571-593,639-649`), so the function's filter would match them if they existed.

## What is broken or missing for an AI agent

- **F-01 — no live producer of collection items.** The only scheduled items with `kind:'collection'` are created inside the `if (buyerDefaults)` block (`marketing-contracts.ts:563-652`), and `buyerDefaults` is true only when `buyerDefaultKey(contract.id)` is in `programsState.applications` (`:505-507`). No production code writes that marker, so `due.length === 0` (`:94`) on every real tick and `settleDueCollections` returns `state` unmodified. The agent can never observe a defaulted collection landing.
- **F-03 — it never posts a reduced receipt.** The function reads `item.amountCents` and posts exactly that value (`:97,103-105`); there is no haircut, no discount and no buyer lookup here. When the collection is the haircut half booked at `marketing-contracts.ts:587` (`amountCents: haircutCents`), it is collected at **full** value — so the 50% haircut is reversed rather than realized.
- The `COLLECTION_RECEIVED` notice uses `item.productId ?? 'buyer'` (`:123`), which for these items is the buyer id (`:588`); the agent therefore sees "collection from <buyer> received" with no link back to the contract id except the notice id.

## How to fix

1. Wire the marker writer from F-01 (stage 1) so the branch and its collection items are reachable in a real run.
2. Decide the intended economics explicitly: if a default truly costs 50%, do **not** re-book the haircut half as a full-value collection at `marketing-contracts.ts:571-593`; write it off to a `marketing` loss account. If the intent is only a 30-day delay, rename the constant and document that no principal is lost.
3. Include `contractId` in the collection item and notice so the agent can reconcile the receipt against the defaulted contract.

## Evidence

Source-verified: `marketing-contracts.ts:81-129,505-507,512-539,542-545,563-593,639-652,654,788-799,807-809`; `market-system.ts:24,184`; caller trace — production callers of `settleDueCollections` are only `marketing-contracts.ts:654`; tests call it at `tests/unit/engine/markets-slot-depth.test.ts:282` and fabricate the marker at `:245,267`. [[lat.md/marketing-channels#Forward contracts and collections]]. Fixed-seed probe unavailable, see folder README.
