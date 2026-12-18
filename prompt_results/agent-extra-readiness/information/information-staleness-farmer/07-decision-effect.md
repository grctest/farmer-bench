# Stage 7 — Decision effect

**Question:** does refreshing a stale item change a work order or settled outcome?

## What works (source-verified)

Yes — four concrete, source-traced decision-effect chains (not advisory-only notices):

1. **Imagery → real VRI settlement.** `applyImageryPrescription` (imagery.ts 263–346) checks `imageryFresh` **first**, then charges 45,000¢ and calls `setVariableIrrigation` (variable-irrigation.ts 136–165) to persist per-zone factors. The factors reach settlement through `water-rights.ts` line 1903: `effectiveMm = appliedMm * deliveryFactor * variableIrrigationFactor(field)` — changing root-zone water and therefore crop outcome. Re-ordering a stale reading and re-applying it changes this settled value. `lat.md/crops.md#Precision imagery and decision support` ("fresh readings can drive real per-zone irrigation multipliers") is satisfied.
2. **Fresh frost advice → blocks harvest work.** `tools/registry-work-orders.ts#createOperationWorkOrder` (1080–1105) uses `activeAdviceReads` to find a fresh `paid_weather_service` frost read; a gated read returns `FROST_RISK` with `enablingTool: 'get_advice'`. An expired read is filtered out — the warning changes whether a harvest order is booked.
3. **Fresh storm/price signal → blocks/works sale and field orders.** `adviceSaleDecision` (market-advice.ts 485–507) refuses expired signals with `STALE_ADVICE`; `sell_spot` (`markets-tool-sell-spot.ts` lines 157, 703) applies `adviceSalePriceMultiplier` only for fresh signals within `ADVICE_SALE_PRICE_CAP_BPS`; `createOperationWorkOrder` (registry-work-orders.ts 991–1053) turns a fresh storm signal into `LIGHTNING_WINDOW`, and an expired signal into `STALE_ADVICE`.
4. **Fresh equipment recommendation → permits purchase.** `machinery.ts` (999–1045) requires a non-expired persisted recommendation (`infoNotExpired`), else `STALE_ADVICE`.
5. **Imagery freshness also gates ecosystem credit claims** (`ecosystem-markets.ts#ecosystemImageryEvidence` 381–393).

Every gate calls `infoNotExpired` (directly or via `activeAdviceReads`/`imageryFresh`/`adviceSignalFresh`) **before** mutating state or settlement. This is a real decision effect, not a notice-only result.

## What is broken / missing

- The *proactive alert* can be missed before the decision (F1, F2, F6), so the mechanic works when used but is not reliably flagged in time. The gates themselves are sound.
- No runtime probe was run; decision-effect evidence is static call-chain tracing.

## How to fix

Fix perception (F1/F2/F6) rather than the gates. Exact symbols in [findings-and-fixes.md](findings-and-fixes.md).
