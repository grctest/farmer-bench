# Stage 4 — Options and futures

**Question:** can the agent open/close hedges, pay premium/margin, exercise or expire options, and survive adverse price moves — or do the risk-management actions themselves break the run?

## Intended behavior (design docs)

`lat.md/enterprise-economics.md#Options and negotiation` documents option premium, intrinsic/time value, margin, exercise decision and settlement. `lat.md/events-markets.md#Contracts and futures` pins an initial margin rate and maintenance rate with forced-liquidation consequences, and records that `futuresSettlementEntries` builds the balanced margin-release/P&L posting for both voluntary `close_position` and Night liquidation. Options must be NAV-neutral under the exploit checks (`lat.md/validity#Exploits, metamorphic, and counterfactual`).

## What works now (seed 1, probes D, D2)

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Open long option | `open_option` (`src/farmbench/tools/registry/advanced-systems.ts:580`) → `optionPremiumCentsPerUnit`/`optionPremiumTotalCents` (`src/farmbench/engine/options.ts:28`, `:40`) | D2: 10 corn calls strike 400 → 16¢/unit premium (160¢) debited to `marketing`, cash credited; `assertStateInvariants` + `assertLedgerBalanced` OK |
| Intrinsic/time value, exercise decision | `options.ts:117`, `:137`, `:196` | D2: ITM long call exercised at engine mark, +600¢ cash, caller `underlyingPriceCents:99999` reported in `ignoredArgs` |
| Settle/expire | `settleOptionPosition` (`options.ts:207`) via `settle_option` (`advanced-systems.ts:726`) | D2: position flips to `exercised`, realized 600¢, ledger balanced |
| Open futures | `buy_futures` (`src/farmbench/tools/registry/markets.ts:1185`), 8% initial margin (`src/farmbench/engine/markets.ts:46`) | D2: 100 bu corn long at 460 → 3,680¢ margin, cash debited, position stored in `state.market.positions` |
| Close at profit / flat | `close_position` (`markets.ts:1294`) → `futuresSettlementEntries` (`src/farmbench/engine/market-system.ts`) | D2: flat close returned 3,680¢ margin, `pnlCents:0`, invariants + ledger OK |
| **Losing close — FIXED (CH-4)** | shared balanced helper in `market-system.ts` (`futuresSettlementEntries`), loss beyond margin to `accounts_payable` | Code-verified; v2 P5 recorded a −6,000¢ close posting cleanly with the same helper |
| **Night forced liquidation — FIXED (CH-5)** | `enforceFuturesMaintenance` calls the same helper; 4% maintenance floor (`markets.ts:49`) | Code-verified; probe D2 did not cross the floor after the seeded path, so no `MARGIN_LIQUIDATION` notice was reproduced, but the posting path is shared with the verified close |
| **Short-option maintenance — FIXED (CH-15)** | `optionMarginCallCents` (`options.ts:307`) now called by the Night options lifecycle (`src/farmbench/engine/financial-lifecycle.ts:157-188`), posting a `margin` debit / `cash` credit and raising position margin | Code-verified; previously a dead helper |

## What is broken or missing now

- **Residual (Low, informational): option expiry is short.** Catalog contracts expire on day 20 (probe D2: `opt-corn-call-dec` `expiry_day:20`), so a season-long hedge requires repeated re-opening; there is no option-roll tool. `lat.md/enterprise-economics.md#Options and negotiation` does not call out this horizon mismatch.
- Futures P&L beyond posted margin becomes an `accounts_payable` obligation (balanced but not fully collateralized); no tool surfaces that tail prominently beyond the standard obligations wall (`get_upcoming_obligations`).
- `place_limit_order` remains an honest notice-only path (`fillSimulated:false`), not a hedge execution seam (CH-9 residual, tracked in stage 3).

## Exact fixes

1. Preserve the shared `futuresSettlementEntries` helper and keep long/short × profit/loss/flat close regressions plus a Night forced-liquidation regression asserting `MARGIN_LIQUIDATION` and `assertLedgerBalanced` (CH-4/CH-5 are fixed; do not regress them).
2. Keep the `optionMarginCallCents` Night caller (`financial-lifecycle.ts:157`) and add a regression that a short option with an adverse mark posts a maintenance call and raises `marginCents`.
3. If a season-long option hedge is intended, add an option-roll tool and surface the `accounts_payable` futures shortfall in `get_upcoming_obligations`; otherwise document the 20-day horizon in `lat.md/enterprise-economics.md#Options and negotiation`.
4. Option and futures argument keys are covered by the schema fallbacks (`src/farmbench/tools/input-schema-fallbacks.ts:24`, `:148`); keep `strikeCentsPerUnit`, `quantityBu`, `qty`, `side` and `positionId` in that key set so native tool callers can reach these tools.
