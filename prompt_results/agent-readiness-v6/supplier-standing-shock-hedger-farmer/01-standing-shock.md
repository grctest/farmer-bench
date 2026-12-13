# Stages 1-2: Standing and shock

## Stage 1 - Standing

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | quote via input-market tool; standing read in `get_input_market`/quote data (`supplierStandingPriceMultiplier`) |
| Reachable | Pass | source-verified | standing starts at the reputation default; orders/settlements change it |
| Executed | Pass | source-verified | `withSupplierSettlementStanding` called from `src/farmbench/engine/input-market.ts:979`; `recordInputSupplierStanding` on cancel (`:461`) |
| Effective | **Partial** | source-verified | per-supplier key is written, but the legacy key is adjusted too, and unrecorded suppliers read the legacy key (SS-01) |
| Observable | Pass | source-verified | quote exposes `supplierStandingPriceMultiplier` and `available` |
| Durable | Pass | source-verified | settlement marker `input_supplier_settled:<orderId>` persists in `programsState.applications`, so a re-delivery cannot double-credit |

Trace: `reputation.ts#recordInputSupplierStanding` seeds the per-id key from
the legacy baseline, then adjusts both the per-id key and
`COUNTERPARTY.inputSupplier`. `getInputSupplierReputationScore` returns the
per-id score when present, else the legacy score. Consequence: after one
supplier settles, every other supplier's default score rises by the same
delta.

## Stage 2 - Shock

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `supplyShockPriceMultiplier`, `supplyShockRationingPct`, `supplyShockSubstitutes`, `activeRationingShock` |
| Reachable | Pass | source-verified | `runConfig.shockFrequencyMultiplier` enables standard-run shocks; `advanceSupplyShocks` in `supply-shocks.ts` |
| Executed | Pass | source-verified | `placeInputOrder` and `inputMarketQuote` both derive rationing/price from active shocks |
| Effective | Pass | source-verified | delivered quantity is `floor(min(quantity, stock*(0.8+0.2*standing)) * (rationing/100 + recovery/100))`; unit price is `base * shockMultiplier * macro * priceShock * standingMultiplier` - caller quantity never bypasses |
| Observable | Pass | source-verified | quote returns `rationingPct`, `priceMultiplier`, `shockIds`, substitutes |
| Expiry | Pass | source-verified | `activeSupplyShocks` filters `supplyShockExpired`; price readers pass only active records |

`supplyShockPriceMultiplier` itself has no clock and floors at 1; every caller
seen (`input-market.ts`, `market-input-quote.ts`, `market-rhythm.ts`,
`machinery.ts#dieselQuoteCentsPerL`) filters with `activeSupplyShocks` first,
so an expired shock stops taxing quotes.
