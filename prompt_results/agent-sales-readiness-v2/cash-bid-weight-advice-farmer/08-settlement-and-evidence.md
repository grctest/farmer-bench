# 08 · Settlement and evidence — does signal-driven value land, or is the layer cosmetic?

**Verdict: Sales settle for real via outlets; the signal layer itself is cosmetic** `[source-verified]` + `[committed-artifact]`

## What lands (via outlets, not signals)

- Cash/receivables: `sellSpotLot` posts cash (or receivables) debit /
  `crop_sales` credit and consumes inventory (`engine/markets.ts:893-933`);
  Night limit fills use the same path (`engine/market-system.ts:1631-1642`).
- NAV: proceeds enter the single NAV fold (`engine/scoring.ts:767`); forecast/
  signal objects are explicitly labelled `settlementInput: false` where they
  appear in observation (`engine/observe.ts:3114-3117,3146-3158`).
- Buyer standing: `recordBuyerSale(state, buyer, revenue)`
  (`engine/buyer-standing.ts:158-164`) — including limit fills
  (`engine/market-system.ts:1660`).
- Invariants: `assertMarket` + `assertMarketRhythmState`
  (`engine/state/invariants.ts:1579-1619`, `invariants-extra.ts:1112-1121`).

## What does not land

- `bidCents`: no outlet accepts it; no ledger memo references it; changing the
  bid (different seed/day) changes no price that settles. The ±2% noise is
  cash-invisible.
- `weight` advice: no sale gate, price, or notice consumes `cls`/`advice`;
  `send_to_processing` re-derives readiness from herd state instead
  (`tools/registry/markets.ts:1248-1496`). Typing a different `weightKg` into
  the tool changes nothing in state (handler returns input state).

## Committed-artifact anchor

`limit_order_fill`: placement OK, zero cash flow, non-core
(`docs/reference/scripted-year-baseline.json:76-93`) `[committed-artifact]`.
`pulse_grain_sale` evidences `sell_spot` cash landing on an unrelated path
(audit 01 stage 08). No committed scenario evidences a bid- or weight-driven
sale, because no such path exists in source (stage 04).

## Verdict restated

Tech PARTIAL (routes + executor live), Econ FAIL: the two signals this persona
is built on are read-only decorations around a sale system that works without
them. F-02 is the fix that would make the lens real.
