# Findings and fixes: prepaid subscription feeds

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Prepaid term is expensed with no unexpired-value asset

- Where: purchase path `src/farmbench/tools/registry/info-economy.ts:550`; `createActiveSubscription` (`src/farmbench/engine/info-subscriptions.ts:103-149`).
- Why it matters: a 365-day prepaid feed is charged in full on purchase day, so NAV drops immediately and an early sale/cancellation recovers nothing; an unexpired prepaid term is an asset in reality.
- Fix: book the purchase as a prepaid asset and amortise it daily (or on expiry) through the Night pass, so the remaining term is counted in NAV.
- Positive regression: buying a feed on day 1 leaves 364 days of prepaid value on the balance sheet.
- Negative regression: at expiry the asset is zero and the feed no longer benefits advice.

## F-02 (Low) Coverage is source-id only

- Where: `SUBSCRIPTION_CATALOG.coveredSourceIds` (`:32-85`), `adviceSubscriptionMultiplier` (`:256-270`).
- Why it matters: a market feed does not improve market reads from other market sources (elevator staff, input supplier), so the agent's expectation of "market coverage" is narrower than the label.
- Fix: publish the exact covered source list in the purchase readout (it already exists in the catalog) and name the uncovered sources.
- Positive regression: the readout lists `market_analyst` as covered and the elevator as not.
- Negative regression: an uncovered source keeps its published error band.
