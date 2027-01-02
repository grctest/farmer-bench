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

## Implementation status

### F-01 (Medium) Prepaid term is expensed with no unexpired-value asset — Implemented and verified

- Files / symbols changed:
  - `src/farmbench/engine/info-subscriptions.ts`: added `prepaidSubscriptionResidualCents(subscriptions, current)`, linear amortisation of the inclusive term (`costCents * remainingDays / termDays`), clamped to `[0, costCents]`, excludes `cancelledAt` records because cancellation ends coverage with no refund.
  - `src/farmbench/engine/scoring.ts`: `collectRawSums` now adds `prepaidSubscriptionResidualCents(state.extendedSystems?.infoNetwork?.subscriptionRecords, { yearIndex, day })` into the `prepaidExpenses` NAV bucket, so the `navAssetTotalCents` / liquidation mirrors both carry it at par.
  - `src/farmbench/tools/registry/info-economy.ts`: `subscribe` response publishes `prepaidResidualCents`; `get_subscriptions` publishes `prepaidResidualCents` plus a `prepaidResidualNote` naming the `prepaidExpenses` bucket.
- Regression tests (`tests/unit/entity-readiness/prepaid-subscription-feeds.test.ts`):
  - `buying a feed on day 1 leaves 364 days of prepaid value on the balance sheet` — 60,000c `market_news` on day 1 → residual 59,836c, `prepaidExpenses` up 59,836c, NAV down only the 164c day-1 amortisation (not 60,000c); state invariants hold.
  - `at expiry the prepaid residual is zero and the feed no longer benefits advice` — residual is 0 on the expiry day, `prepaidExpenses` returns to the pre-purchase level, and the day after expiry `get_advice` for `market_analyst` pays the 50,000c fee with `subscriptionWaiver: false`.
  - `cancelling writes off the prepaid residual with no refund` — `cancel_subscription` leaves cash untouched and drops the residual to 0.
- Intentional behaviour change: purchasing a prepaid feed now lowers NAV by its day-1 amortisation only instead of the full price; the residual amortises daily and reaches 0 on expiry or cancellation.

### F-02 (Low) Coverage is source-id only — Implemented and verified

- Files / symbols changed:
  - `src/farmbench/tools/registry/info-economy.ts`: added `subscriptionCoverageReadout(coveredSourceIds)`; it publishes the exact `coveredSourceIds`, the derived `uncoveredSourceIds` from `PUBLISHED_ADVICE_SOURCES`, and a `coverageNote` naming both. Wired into the `subscribe` response, every `catalogue` row of `get_subscriptions`, and the top-level active-coverage section of `get_subscriptions`.
- Regression tests:
  - `the purchase readout names market_analyst as covered and every other published source as uncovered` — covered `['market_analyst']`, uncovered contains `crop_consultant` and `paid_weather_service`, not `market_analyst`; the same fields appear on the `get_subscriptions` catalogue row.
  - `an uncovered source keeps its published fee and error band` — after a `market_news` purchase, `get_advice` from `crop_consultant` still pays 15,000c with `subscriptionWaiver: false` and an unchanged `observationFidelity`.
- Intentional behaviour change: the purchase/listing readouts now carry the exact covered and uncovered published source ids, so the buyer sees that a market feed covers only `market_analyst`.

### Evidence

- `bun test tests/unit/entity-readiness/prepaid-subscription-feeds.test.ts` — 5 pass, 0 fail.
- `bun test tests/unit/contractfixes-info.test.ts` — 6 pass, 0 fail (unrelated regression guard).
- `bunx biome check` on the three touched files — clean.

### Stale audit-line notes (recorded, not blocking)

- The audit's `market_news` price 24,000c in `stages.md` is stale; the current catalog price is 60,000c (`SUBSCRIPTION_CATALOG`), and the regression tests use 60,000c.
