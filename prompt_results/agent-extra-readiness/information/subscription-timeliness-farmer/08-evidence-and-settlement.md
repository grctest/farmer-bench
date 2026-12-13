# Stage 8 - Evidence and settlement

Verdict: **partial**. Static evidence is strong, but the fixed-seed 365-day A/B was **not re-probed** in this batch.

## What the stage promises

A fixed-seed 365-day year should produce observable evidence that paid
fidelity/timeliness landed, or the mechanic is cosmetic.

## What the source predicts for a seed-1 A/B

- market_news (24,000 cents): analyst advice noise 0.65x, lag 1 day shorter,
  visit fee waived (SUBSCRIPTION_CATALOG, info-subscriptions.ts:33-45).
- weather_premium (18,000 cents): weather-service advice noise 0.6x, fee
  waived, detailed forecast bands unlocked (46-58; observe.ts:543, 586-606).
- agronomy_service (42,000 cents): consultant noise 0.65x, lag 1 day shorter,
  fee waived (59-71).
- advisory_desk (60,000 cents): lender and dealer noise 0.55x, fees waived
  (72-84).
- Every one of these is a prepaid 365-day term, so a mid-year purchase still
  expires at the term end, not at the season end.

## Existing test evidence

- `src/farmbench/engine/info-subscriptions.ts` is exercised indirectly by the
  advice and scouting tests; no test was found that asserts the lag reduction
  actually moves `dueAt`, or that the fee waiver matches the ledger entry.

## What is missing for an AI agent

- The A/B run: **not re-probed** (batch rule).
- A test that `subscribe`'s quoted `expiresAt` equals the persisted expiry
  (SUB-02).
- A test that `coveredBySubscription` is false for an uncovered zero-cost
  source (SUB-01).

Runtime: **not re-probed**.
