# Stage 5 — Fee bands

For a carry trade to be honest, expiry-aware fees must be charged and must reach cash. `CONTRACT_FEE_BANDS` is the catalog-backed fee table the docs cite, but it is explicitly a forward-family table: exchange-traded futures are out of scope. `buy_futures` therefore charges only a margin deposit and no fee at all, and three of the band helpers are published but referenced only by tests.

## What works

- `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) is a real, source-registered table with named bands (HTA lock/roll/shortfall, basis lock, min-price premium/service, deferred-pay storage) and midpoint helpers (`:48-109`). [[lat.md/catalog-domains#Products, markets, and finance]]
- Live forward-family callers exist for most of it: `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu()` (`src/farmbench/engine/marketing-contracts.ts:4,9-12`), `htaShortfallCancellationFeeCentsPerBu` at `:1039`, `minimumPricePremiumCentsPerBu` + `minimumPriceServiceFeeCentsPerBu` at `:342-343`, and `contractRollOutcome` is called by a real tool (`src/farmbench/tools/registry/advanced-systems.ts:905-912`) that posts its fee to `marketing`/`cash` (`:920-948`). [[lat.md/marketing-channels#Forward contracts and collections]]
- `deferredPayStorageFeeCents` correctly returns 0 for a post-Jan-1 payment (`calibrated-finance.ts:96-109`), matching its documented rule.
- Futures margin itself is a real cash debit at entry (`registry/markets.ts:1216-1226,1253-1277`), so *some* cash effect exists — it is just not an expiry-aware fee.

## What is broken or missing for an AI agent

- **No futures fee exists (F-05).** The table's own comment says "exchange-traded options and futures are out of scope; only forward-family contracts are modeled" (`calibrated-finance.ts:31-36`). `buy_futures` has no fee branch — only the 8% margin (`registry/markets.ts:1215-1226`) — and `futuresSettlementEntries` (`market-system.ts:709-751`) handles only margin and P&L. A deferred carry position is therefore charged no storage/roll cost, so a "carry trade" cannot be priced correctly.
- **Three documented band helpers have no production caller (F-06).** `htaLockFeeCentsPerBu` (`calibrated-finance.ts:48-53`), `basisLockFeeCentsPerBu` (`:72-77`) and `deferredPayStorageFeeCents` (`:96-109`) are referenced only in `tests/unit/engine/calibrated-finance.test.ts:6,15,25,57-64`; no `src/` call site exists. [[lat.md/marketing-channels#Forward contracts and collections]] describes the bands as if live.
- **Even the live forward roll lets the caller set the fee.** `advanced-systems.ts:904` reads `feeCentsPerUnit = numberArg(input, 'feeCentsPerUnit', 0)` and passes it to `contractRollOutcome` (`:907-912`), so a provider call can choose a zero fee. The new price is engine spot (`:885,910`), so the quote itself is not forgeable, but the cost side is caller-controlled (F-04).
- No expiry dimension on any band: no band key or helper accepts a delivery day, so "expiry-aware fees" cannot be expressed even for forwards.

## How to fix

- Add a `FUTURES_ROLL_FEE_CENTS_PER_BU` band to `CONTRACT_FEE_BANDS` (or a dedicated `FUTURES_FEE_BANDS`) with an explicit expiry-day/carry component, plus a `futuresRollFeeCents(expiryDay)` helper.
- Charge it in `buy_futures`/`close_position` (or a new `roll_futures` tool) as a `marketing`-debit / `cash`-credit posting, and echo `feeCents` in the result data so the agent can see realized carry net of cost.
- Wire `htaLockFeeCentsPerBu`, `basisLockFeeCentsPerBu` and `deferredPayStorageFeeCents` into the corresponding handlers in `marketing-contracts.ts`, or delete them from the docs/API if they are intentionally calibration-only; remove caller-supplied `feeCentsPerUnit` from `advanced-systems.ts:904` and derive it from the band.

## Evidence

- Source-verified: `calibrated-finance.ts:31-45,48-109`; `marketing-contracts.ts:4,9-12,342-343,1039`; `advanced-systems.ts:904-912,920-948`; `registry/markets.ts:1215-1226,1253-1277`; `market-system.ts:709-751`; `tests/unit/engine/calibrated-finance.test.ts:6,15,25,57-64`.
- Wiki links: [[lat.md/catalog-domains#Products, markets, and finance]], [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/validity#Calibration and performance]].
- The single `--seed 1` probe shows no fee line item for futures (the driver opens none); the dead-helper conclusion is source-verified by the absence of any `src/` caller.
