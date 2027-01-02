# Stages: prepaid subscription feeds

All rows `source-verified`. No runtime probe. Catalog: `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` (`:32-85`) — `market_news` 24,000c/0.65, `weather_premium` 18,000c/0.6, `agronomy_service` 42,000c/0.65, `advisory_desk` 60,000c/0.55; all 365 days with covered source ids, lag reduction and visit-fee waiver. Purchase `createActiveSubscription` (`:103`), duplicate guard `hasActiveSubscription` (`:150`), noise `subscriptionNoiseMultiplier` (`:162`), fee/lag `advisedVisitCostCents` (`:176`), `advisedLagDays` (`:194`), coverage `adviceSubscriptionMultiplier` (`:256`), `scoutingSubscriptionMultiplier` (`:211`). Purchase tool: `src/farmbench/tools/registry/info-economy.ts:516`, `:550`.

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Catalog identity | Closed catalog; `subscriptionDefinition` throws for an unknown id (`:92-101`); a caller cannot declare coverage | Pass |
| 2 | Purchase and term | One cash expense, unique record, 365-day expiry; duplicate active feed refused (`info-economy.ts:516-560`; `:150-160`) | Pass |
| 3 | Coverage-scoped benefit | Multiplier applied only to covered source ids; uncovered source keeps its band (`:256-270`) | Pass |
| 4 | Lag and visit cost | `advisedLagDays` takes the largest covered reduction; `advisedVisitCostCents` waives a covered source's fee (`:176-210`) | Pass |
| 5 | Expiry and recurrence | `infoNotExpired` gates the benefit; a second season needs a new purchase (no reuse of the prepaid term); the purchase is expensed with no NAV residual (F-01) | Partial |

## Notes

- Subscriptions are advisory inputs (`settlementInput: false` in the observation slice), not settlement authorities.
- A subscription covers only the named source ids (e.g. `market_news` covers `market_analyst`, not the elevator or input supplier), which is honest but narrow.

## Post-fix status

- Row 5 (expiry and recurrence): F-01 fixed — the prepaid term carries an unexpired-value NAV residual (`prepaidSubscriptionResidualCents`) that amortises daily and reaches zero on expiry/cancellation, so a prepaid feed is no longer expensed in full on purchase day.
- Row 3 (coverage-scoped benefit): F-02 fixed — the `subscribe` and `get_subscriptions` readouts now publish both `coveredSourceIds` and the derived `uncoveredSourceIds` with a `coverageNote`.
