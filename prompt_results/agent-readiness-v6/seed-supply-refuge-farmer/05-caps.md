# 64 Stage 5 — Caps (stock caps, quantities, buffer limits)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `order_input` quantity via `quantity|qty` (numberArg); schema generated fallback (see 02 caveat) | `tools/registry/inputs.ts:168-172` |
| Registration | Single `order_input` entry | `inputs.ts#inputsToolEntries` |
| Handler | Forwards quantity to `placeInputOrder`; engine: `!isSafeInteger || <=0 → VALIDATION_ERROR{quantity,reason}` unchanged state | `input-market.ts:599-605` |
| Mutation | Cap: `cap=INPUT_STOCK_CAPS[category] ?? MAX_SAFE_INTEGER`; `orderStock=min(cap,max(0,floor(persistedStock)))` if persisted seam is a finite number else `cap`; `stocked=min(qty, inputAvailability(orderStock,qty,standing/100))` | `input-market.ts:658-677` |
| Night caller | Delivery adds lot quantity without cap re-check | `input-market.ts#deliverDueInputOrders:1078-1093` |
| State | Caps: seed 20,000,000; fertilizer 1,000,000; crop_protection 50,000; feed 500,000; fuel 50,000; bee_supply 10,000; bedding 100,000; soil_amendment 500; livestock 10,000; utility 1,000,000 (sale units) | `input-market.ts#INPUT_STOCK_CAPS:257-268` |
| Observation | Quote: `capUnits, onHand, inTransit, available` (=rationed cap, **not** on-hand+incoming headroom) | `market-input-quote.ts:80-88,124-131` |
| Ledger/NAV | Prepaid = fulfillable×unit−discount; no cap-related posting | `input-market.ts:786-915` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial** (per-order cap yes; cumulative cap no) | below |

## Key arithmetic (source-verified)

1. **Persisted-stock seam is never written.** Search: `extendedSystems.inputMarket.stock`
   is read only at `input-market.ts:659`; no writer exists in
   `src/farmbench/**/*.ts` (the only other `inputMarket` seam use is a notice
   guard in `market-system.ts:773`). So `orderStock` is always the category cap.
2. **Cap is per order, not per farm.** `placeInputOrder` never sums
   on-hand (`state.inventory`) or in-transit (`scheduled`) quantities against
   the cap. Repeated orders each up to the cap accumulate without bound
   (cash permitting). Quote displays `onHand+inTransit` but mutation ignores them.
3. **Standing fill:** neutral score 50 → `inputAvailability(cap,qty,0.5)`
   = round(min(cap,qty)×0.9). For qty≤cap, fill≈90% (see 02). For qty>cap,
   fill = round(cap×0.9) (PARTIAL_FILL).
4. Quantities delivered are the fulfillable integer; inventory lot quantity
   can be fractional only via other paths (feed kg etc.), seed units from
   orders are integers by construction.

Contrast (65): yard fuel **does** enforce cumulative
`onHand+incoming+litres ≤ 2000` — the input-order path has no equivalent.

## Gate verdicts

- **Exposed: Pass** — caps published in quotes (`capUnits`).
- **Reachable: Pass** — agent can order up to cap in one call.
- **Executed: Partial** — per-order cap + safe-integer executed; cumulative
  buffer/hoarding limit not executed.
- **Effective: Partial** — cap stops single-call abuse, not stockpiling;
  `available` in quote overstates attainable cumulative stock.
- **Observable/recoverable: Partial** — onHand/inTransit/available shown,
  but no `headroom = cap − onHand − inTransit` and no rejection code for
  cumulative breach (because there is no breach).
- **Settled/durable: Pass** for quantities that do arrive (lot quantity =
  scheduled fulfillable, posted once).
- **Repeatable/economical: Partial** — repeat ordering works; economical
  buffer sizing is agent-side only, not engine-enforced. Persona claim
  "within caps" is therefore only partly engine-backed.

Finding → **64-M4** (cumulative cap not enforced; persisted-stock seam dead).
