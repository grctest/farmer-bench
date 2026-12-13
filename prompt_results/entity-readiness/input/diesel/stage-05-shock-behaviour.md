# Stage 5 - Shock behaviour

A rationing or price shock must expire on its end date and must not keep taxing later quotes.

**Verdict: Fully functional (source-verified), with one latent helper caveat.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Expiry is date-based | Pass | source-verified | `src/farmbench/engine/supply-shocks.ts#activeSupplyShocks:88-96` keeps only `status === 'active' && !supplyShockExpired(record, clock)` |
| Expired records are retired | Pass | source-verified | `#expireSupplyShocks:99-108`, advanced at `supply-shocks.ts:286` |
| Diesel quote uses only active shocks | Pass | source-verified | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1500-1509` calls `activeSupplyShocks` before `supplyShockPriceMultiplier` |
| Input orders use only active shocks | Pass | source-verified | `src/farmbench/engine/input-market.ts:727-751` computes `activeShocks` once and passes it to both rationing and price helpers |
| Market readouts use only active shocks | Pass | source-verified | `src/farmbench/engine/market-rhythm.ts:350-372`; `src/farmbench/tools/registry/market-input-quote.ts:83`, `134` |
| Helpers themselves reject expired records | Latent caveat | source-verified | `supplyShockPriceMultiplier:112-123` and `supplyShockRationingPct:142-154` check only `record.status === 'active'`; a future caller passing raw `state.supplyShocks.records` would keep the old multiplier after the end date |
| Shock cannot create cheap fuel | Pass | source-verified | The price multiplier is floored at 1 (`supply-shocks.ts:117-122`), and the delivery cost floors the base (`fuel-pricing.ts:52`) |

## Full trace

- **Public tool:** `refuel`, `order_input`, input-market quote tools.
- **Handler:** `machinery-logistics.ts:877-885`; `inputs.ts:165-455+`.
- **Mutation:** quote only; shock records advance at `supply-shocks.ts:286`.
- **Night caller:** the supply-shock advance pass that calls `expireSupplyShocks`.
- **Observation:** `market-rhythm.ts` publishes `active`, `expired`, `rationingPct`, `priceMultiplier`.
- **Ledger effect:** none directly; the quoted price feeds the purchase postings.
- **Source symbols:** `activeSupplyShocks`, `expireSupplyShocks`, `supplyShockPriceMultiplier`, `supplyShockRationingPct`, `supplyShockExpired`.
- **Evidence class:** source-verified.

## Analysis

Every live diesel and input quote resolves its shock list through `activeSupplyShocks`, so an expired shock stops taxing the day after its end date, and the multiplier can only raise a price. The remaining risk is structural: the two pricing helpers trust their caller to pre-filter, so the expiry guarantee lives at call sites rather than in the helper. That is worth a guard comment or an internal expiry check, but it is not a current behavioral defect.

## Stage findings

None counted. Latent caveat: `supplyShockPriceMultiplier`/`supplyShockRationingPct` do not filter expired records themselves.
