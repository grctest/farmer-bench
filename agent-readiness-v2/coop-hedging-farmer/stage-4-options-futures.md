# Stage 4 — Options and futures

**Question:** can the agent open/close hedges, pay premium/margin, exercise or expire options, and survive adverse price moves — or do the risk-management actions themselves break the run?

## Intended behavior (design docs)

`lat.md/enterprise-economics.md#Options and negotiation` documents option premium, intrinsic/time value, margin, exercise decision and settlement. `lat.md/events-markets.md#Contracts and futures` pins an initial margin rate and maintenance rate with forced-liquidation consequences, and specifically records that `futuresSettlementEntries` builds the balanced margin-release/P&L posting for both voluntary close and Night liquidation (`lat.md/events-markets.md#Contracts and futures`). Options must be NAV-neutral under the exploit checks (`lat.md/validity.md`).

## What works now

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Open long option | `open_option` at `src/farmbench/tools/registry/advanced-systems.ts:556`; premium `strike × premium_pct/100` at `src/farmbench/engine/options.ts:28-49` | P4: 10 calls strike 400 → 16¢/unit = 160¢ debited to marketing, cash credited |
| Open short option | `optionMarginCents` (`options.ts:52-64`) plus premium received | Works; margin posted at open |
| Intrinsic/time value, exercise, expiry | `options.ts:117-183`, `:196-257`, `settle_option` at `advanced-systems.ts:702` | P4: ITM long call exercised → engine mark cash +600, self-reported `underlyingPriceCents:99999` ignored (`ignoredArgs`) |
| Auto-settle at expiry | `src/farmbench/engine/financial-lifecycle.ts` option pass | Wired |
| Open futures | `buy_futures` at `src/farmbench/tools/registry/markets.ts:1085`; 8% initial margin `src/farmbench/engine/markets.ts:46`, `:1118-1121` | P5: 100 bu long at 460 → 3,680¢ margin, cash −3,680 |
| Close at profit / flat | `close_position` (`markets.ts:1194`) | Works |
| **Close a losing position — FIXED since v1 (CH-4)** | `src/farmbench/engine/market-system.ts#futuresSettlementEntries:668-710` via `markets.ts:1223` | P5: long at 460, mark 400, pnl −6,000 → `OK`, cash return 0, ledger `BALANCED`, invariants `OK`; excess loss booked to `accounts_payable` (`:694-701`) |
| **Night forced liquidation — FIXED since v1 (CH-5)** | `enforceFuturesMaintenance` calls the same helper at `market-system.ts:737`; 4% floor at `src/farmbench/engine/markets.ts:49` | Code-verified balanced; the P5 night probe did not cross the 4% floor after the seeded price path, so no liquidation notice was reproduced, but the posting path is shared with the verified losing close |
| Maintenance margin for short options — still dead | `optionMarginCallCents` (`options.ts:307-326`) | **CH-15 (still-open, Low):** no callers anywhere; short options have only initial margin |

## What is broken or missing now

- **CH-15 (still-open, Low):** `optionMarginCallCents` is a published helper with no Night caller; short-option maintenance is never enforced. This is a survivable design gap, not a crash.
- Option expiry days in the catalog are short (e.g. `expiry_day: 20` for `opt-corn-call-dec`, P4), so a season-long hedge requires repeated re-opening; there is no roll tool for options.
- Futures P&L beyond posted margin becomes an `accounts_payable` obligation (`market-system.ts:694-701`), which is correct and balanced but means the agent cannot assume the hedge is fully collateralized; no tool surfaces that payable prominently beyond standard obligations.
- `place_limit_order` still records a resting `limit_order` scheduled item with no fills (`markets.ts:753-775`); it is honest now but still not a hedge execution path (CH-9 residual).

## Exact fixes

1. Preserve the shared `futuresSettlementEntries` helper and add/regress tests for long/short × profit/loss × flat closes plus a Night forced liquidation that expects `MARGIN_LIQUIDATION` and `assertLedgerBalanced` (implementation-status already lists these; keep them).
2. Either wire `optionMarginCallCents` into the Night options lifecycle (`src/farmbench/engine/financial-lifecycle.ts`) with a published maintenance band and a payable posting when unmet, or remove the helper and document that short options carry only initial margin.
3. Add an option roll tool if a season-long hedge is intended, and surface the `accounts_payable` futures shortfall in `get_upcoming_obligations` so the agent sees the tail risk of an adverse hedge.
