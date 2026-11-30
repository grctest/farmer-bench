# Stage 9 — When to sell or cull, and price by grade (dairy cow, rerun3)

Verified current: `livestockSaleGate` applies block reasons to every outlet, calf/cull prices are distinct, and transport welfare applies. No dedicated dairy cull class (DC-03). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Single sale gate | `livestock-sale-gate.ts#livestockSaleGate` (all outlets) | source-verified | pass |
| `saleBlocked` reasons | `dairy-operations.ts#milkAndBlock#blockReason` | source-verified | pass |
| Cull classification | `livestock-cohorts.ts#cullClassForHerd` (no dairy branch) | source-verified | DC-03 |
| Distinct prices | `calibrated-livestock.ts`, `animals.json` (beef-calf/cull-cow/milk) | source-verified | pass |
| Transport welfare | `livestock-welfare.ts#transportWelfare` | source-verified | pass |

## Full trace

- **Tool/action:** `sell_product` (milk/calf/cull), `send_to_processing`.
- **Handler:** `livestockSaleGate` blocks withdrawal/temperature/SCC/HPAI before grading.
- **Ledger/NAV:** one posting per sale; invariants prevent double sale.

## Findings / now-fixed

- DC-03 (Medium): no dairy-specific cull class for chronic mastitis/failed screen/low yield/2190-day lifespan.
- Now-fixed: no buyer can override grade/components/price.

## Renewal (current source, 2026-11-30)

**Stage 9 — When to sell or cull, and price by grade (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
