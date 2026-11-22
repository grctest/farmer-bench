# Stage 6 — Intent versus settlement

This stage confirms the suspected seam at its sharpest point. `place_limit_order` records intent only — it parks a `SCHED-n` scheduled item, returns `fillSimulated:false, cashEffectCents:0`, and its own description says fills are not simulated. A full-tree grep finds **no production consumer of `kind:'limit_order'`**, so the parked intent never fills, expires cleanly, debits or credits cash, or touches a receivable. Real settlement exists in entirely separate tools that the bid/advice signals never reach.

## What works

- `place_limit_order` is registered (`src/farmbench/tools/registry/markets.ts:761-789`, `domain:'markets'`, `phase:'M/A/E'`) and returns a deterministic `SCHED-{n}` id plus the stored `dueDay`, `kind`, and `amountCents` (`:771-785`); a committed test asserts the `fillSimulated:false` contract (`tests/unit/tools/wave-c-integrity.test.ts:82-94`). [[lat.md/tool-domains#Result codes]]
- A genuine settlement path exists for crops: `sell_spot` → `counterpartySalePriceCents` (`:200-217`) → `settledLotPriceCents` (`:440-473`) → `sellSpotLot` (`:518-538`), which debits `cash` (or `receivables`) and credits `crop_sales` in the ledger (`src/farmbench/engine/markets.ts:445-484`). [[lat.md/finance#Ledger]]
- A genuine livestock receivable path exists: `send_to_processing` books a weight-graded carcass/meat receivable (`src/farmbench/tools/registry/markets.ts:1359+,1463-1496`) collected 14 days later by `settleDueProcessing` (`src/farmbench/engine/market-system.ts:642+`). [[lat.md/marketing-channels#Forward contracts and collections]]
- Buyer standing is real state: `recordSaleReputation` advances counterparty reputation on a settled sale (`src/farmbench/reputation.ts:154-161`, called at `registry/markets.ts:539-543`), and `applyDeliveryWindowMisses` lowers standing on a missed delivery (`src/farmbench/engine/market-system.ts:568-635`).

## What is broken or missing for an AI agent

- **No executor for `limit_order`.** The only source references to `'limit_order'` are the tool's own `kind` and result (`registry/markets.ts:774,783`). A full `src/farmbench` grep for `fillSimulated`/`cashEffectCents` finds only the same tool. `PAYABLE_SCHEDULED_KINDS` contains `contractor_booking`, `lease_payment`, `coop_capital_call` only (`src/farmbench/engine/finance/obligations-night.ts:46-50`), so the parked item never appears on the payable wall either.
- **Intent is priced by the caller, not the engine.** The stored `amountCents` is `numberArg(input,'priceCents',0)` (`registry/markets.ts:775`). Because nothing executes it, the caller's mark has no cash effect — but this is the one place in the market surface where a caller price is *accepted*, which is misleading to an agent comparing tools (see Stage 7).
- **No lifecycle for the resting order.** There is no cancel tool, no fill check against `state.market.pricesCents`, and no expiry notice; the item only accumulates in `state.scheduled` with an id derived from `state.scheduled.length + 1` (`:772`), which can collide after other scheduled items are removed.
- **Signal-driven sale is unreachable.** `cashBidCents` and `weightClassAdvice` are never passed to `sell_spot` or `send_to_processing` (grep traces in Stages 2–3), so an agent that "places" a limit order at its interpreted bid has done nothing, and an agent that sells directly ignores the signal. Both paths end at the same missing bridge.

## How to fix

1. Remove `place_limit_order` until an executor exists, or implement a `settleLimitOrdersNight` pass that, for `kind:'limit_order'`, compares the engine quote from `counterpartySalePriceCents` against the stored threshold, calls `sellSpotLot`, posts the ledger, records reputation, and emits a fill/expiry notice.
2. Derive the threshold from `cashBidCents` server-side rather than trusting `input.priceCents`; reject caller `priceCents` with `INVALID_SALE` as `sell_spot` does.
3. Use `core/ids.ts#uniqueNoticeId`-style unique ids for parked orders and add `cancel_limit_order` plus a `status` field (`resting|filled|expired|cancelled`).
4. Wire the executor into `createMarketSystem`'s Night pass and add a seeded test asserting a favourable quote produces cash and a standing update, while an unfavourable quote leaves state unchanged. [[lat.md/simulation#Tick ordering]]

## Evidence

- `src/farmbench/tools/registry/markets.ts:761-789,200-217,440-473,518-538,539-543,1359+,1463-1496`; `src/farmbench/engine/markets.ts:445-484`; `src/farmbench/engine/market-system.ts:568-635,642+`; `src/farmbench/engine/reputation.ts:154-161`; `src/farmbench/engine/finance/obligations-night.ts:46-50`; `tests/unit/tools/wave-c-integrity.test.ts:82-94`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
