# Stage 2 — Macro pricing

Verify catalog base prices, commodity-index coupling, supplier tiers, and shocks
produce one honest quote shared by reads and mutations.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Partial | `macroCouplingReadout` published in order data (`input-market.ts:1006`) |
| Reachable | Pass (source) | `macrodAdjustedUnitPriceCents` called in `placeInputOrder` (`input-market.ts:770`) |
| Executed | Pass (source) | Commodity leg computed from corn reference (`input-market.ts:762-769`) |
| Effective | **Partial** | Energy leg never applied: call omits `energyMovePct`; readout hard-codes 0 |
| Observable/recoverable | Partial | Readout reports `energyMovePct: 0` even when betas are non-zero |
| Settled/durable | Pass (source) | Quote flows into prepaid and inventory value |
| Repeatable/economical | Not re-probed | — |

## Trace

- **Tool/schema.** `order_input` result fields `priceIndexId`, `commodityMovePct`,
  `betaCommodity`, `betaEnergy`, `energyMovePct`, `priceShockApplied`
  (`input-market.ts:1002-1007`).
- **Handler.** `macroAdjustedUnitPriceCents` (`input-market.ts:119`) applies
  `commodity` and `energy` betas from `MACRO_COUPLING_BETAS` (`input-market.ts:59`).
- **Engine mutation.** Adjusted quote becomes `unitPriceCents`, then cost and
  prepaid posting (`input-market.ts:770-932`).
- **Scheduler/Night caller.** Market prices update in the markets system; input
  quote reads `state.market`.
- **Persisted state/invariants.** Quote is not persisted separately; it is baked
  into the scheduled delivery amount.
- **Observation/alert.** Readout only.
- **Ledger/NAV.** Inventory at the paid amount.
- **Source symbols.** `macroAdjustedUnitPriceCents`, `macroCouplingReadout`,
  `MACRO_COUPLING_BETAS`.
- **Evidence class.** source-verified.

## Finding

**IB-04 (Medium, still open).** `placeInputOrder` calls
`macroAdjustedUnitPriceCents(shockQuotedCents, product.price_index ?? null, commodityMove)`
(`input-market.ts:770-774`) with no fourth argument, so `energyMovePct`
defaults to 0 (`input-market.ts:123`). `macroCouplingReadout` likewise returns a
literal `0` (`input-market.ts:81`). Diesel's energy beta (0.6) and fertilizer's
(0.25) therefore never move the quote, so the "buy on macro dips" edge is blind to
the energy leg. Fix and regressions in
[findings-and-fixes.md](findings-and-fixes.md#ib-04).

The commodity leg *is* honest and shared between the order mutation and the
reported readout. Stage verdict: **partial**.
