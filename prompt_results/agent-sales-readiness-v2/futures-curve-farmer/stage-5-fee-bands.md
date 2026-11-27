# Stage 5 — Fee bands

Carry must be charged, not just quoted. `CONTRACT_FEE_BANDS` still explicitly excludes exchange-traded futures, and no expiry-aware fee reaches cash. Two formerly dead band helpers are now live, but that does not cover the futures seam.

## What works

- `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) publishes forward-family bands (HTA lock/roll/shortfall, basis lock, minimum-price premium/service, deferred-pay storage) with explicit cents/bushel values; the band-midpoint helpers are centralized at `:58-100`.
- `htaLockFeeCentsPerBu` and `basisLockFeeCentsPerBu` are now live (`src/farmbench/engine/marketing-contracts.ts:56,71`, plus `src/farmbench/engine/observe-views.ts:706`), closing part of v1's dead-helper finding. [[lat.md/marketing-channels#Forward contracts and collections]]
- `buy_futures` charges a real 8% initial margin (`src/farmbench/tools/registry/markets.ts:735-739`) and `futuresSettlementEntries` posts balanced P&L (`src/farmbench/engine/market-system.ts:780-822`).

## What is broken or missing for an AI agent

- The constant's own comment says "Exchange-traded options and futures are out of scope; only forward-family contracts are modeled" (`calibrated-finance.ts:31-36`). There is no `FUTURES_ROLL_FEE_CENTS_PER_BU`, no expiry/carry component in any fee, and `futuresSettlementEntries` takes only `(marginCents, pnlCents)` (`market-system.ts:780-783`). A carry trade pays no storage/roll cost, so its net edge is overstated.
- `deferredPayStorageFeeCents` (`calibrated-finance.ts:107-120`) still has no production caller — only `tests/unit/engine/calibrated-finance.test.ts:15,63-64` — so the deferred-pay storage band is advertised but never charged. [[lat.md/catalog-domains#Products, markets, and finance]]

## How to fix

Add an engine-derived `FUTURES_ROLL_FEE_CENTS_PER_BU` (with an expiry/carry component) to `CONTRACT_FEE_BANDS`, charge it in `futuresSettlementEntries`/a new `roll_futures` path as a `marketing` debit/`cash` credit posting, and echo `feeCents` in results. Wire or retire `deferredPayStorageFeeCents`.

## Evidence

- `src/farmbench/engine/calibrated-finance.ts:31-45,58-120`; `src/farmbench/engine/marketing-contracts.ts:56,71`; `src/farmbench/engine/observe-views.ts:706`; `src/farmbench/engine/market-system.ts:780-783`; `src/farmbench/tools/registry/markets.ts:735-739`.
- Retry-verified callers of `deferredPayStorageFeeCents`: definition plus `tests/unit/engine/calibrated-finance.test.ts:15,63-64` only.
- Probe unavailable; source-verified.
