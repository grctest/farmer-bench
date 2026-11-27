# Stage 4 — Timeliness

**Question:** do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag?

**Source-verified — yes.** `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` (lines 183-197) takes the **largest** `lagReductionDays` among active subscriptions whose `coveredSourceIds` include the source id, so an unrelated bundle cannot make another source timely. `#advisedVisitCostCents` (lines 165-175) returns 0 only when a covering subscription is active.

Live consumer `src/farmbench/tools/registry/info-advice.ts`:

- line 323-328 publishes `coveredBySubscription` per source from `advisedVisitCostCents`;
- line 361-366 sets the actual `visitCostCents` from the same authority;
- line 424-429 computes `lagDays` via `advisedLagDays`;
- line 464 uses `stalenessMultiplier = 1 + lagDays × 0.15`, so a shorter lag tightens the immediate read's noise;
- line 497 uses `provisionalLabelDay = offsetInfoDays(current, −lagDays)`;
- line 539 passes `lagDays` into `makePendingAdviceRequest`, which sets `dueAt` (`market-advice.ts:295-315`). `advanceAdviceNight` delivers the signal only when `compareInfoDates(dueAt, current) <= 0` (`market-advice.ts:317-397`).

Both fields are therefore state-derived, coverage-scoped, and change when and how a read arrives. **Verdict:** functional. No finding.
