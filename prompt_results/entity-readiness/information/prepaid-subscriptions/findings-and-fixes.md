# Findings and fixes — Prepaid information subscriptions — current-source re-audit

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 2 | 1 |

## PS-01 — Low: Expired subscription records accumulate against the cap

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `subscribe` (`tools/registry/info-economy.ts:408-500`) appends every purchase to `subscriptionRecords` (`:480-491`) and checks `length + 1 > MAX_SUBSCRIPTIONS = 12` (`:99`, `:450`). `activeSubscriptions` filters expired records only at read time (`info-subscriptions.ts:123-136`); there is no pruning action, so repeated annual renewals across many seasons can eventually hit `LIMIT_REACHED` with few active feeds.
- **Exact fix:** Prune expired records at purchase time or count only active records against `MAX_SUBSCRIPTIONS`.
- **Positive regression:** A fifth feed purchased in season 3 succeeds because only current records count toward the cap.
- **Negative regression:** A duplicate active purchase still returns `ALREADY_ACTIVE` and the cap still bounds concurrent active records.

## PS-02 — Low: Expired feed benefit ends without a renewal hint on the advice path

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `adviceSubscriptionMultiplier:245-280` returns fidelity 1 for an uncovered source and `advisedVisitCostCents:165-175` / `advisedLagDays:183-197` restore the published cost/lag after expiry. Enabling tools appear in `get_weather_forecast` when premium is absent (`tools/registry/observe.ts:605`) and in `get_info_value` pricing (`info-value.ts:134-140`), but `get_advice` itself returns the uncovered band without naming `subscribe`.
- **Exact fix:** Add `enablingTool:'subscribe'` and the missing offer id to `get_advice` data when a covering offer exists but is inactive.
- **Positive regression:** After expiry, a `get_advice` read on the covered source shows its published band plus the renewal tool.
- **Negative regression:** With an active covering feed, no renewal hint is emitted and the covered fee stays waived.

## PS-03 — Verdict-level: Economic viability is not verifiable without an authorized probe

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** No fixed-seed dispatcher run, `bun test`, check chain or model provider was authorized. Source arithmetic proves the catalog prices (18,000–60,000¢), 365-day terms and fee/lag/noise effects, not a season-level return per feed.
- **Exact fix:** With authorization, run seed-7 365-day dispatcher seasons per feed with and without the subscription, comparing advice error, visit cost, lag and net NAV.
- **Positive regression:** A reproducible season shows balanced postings and a measurable feed-attributable fidelity/cost delta.
- **Negative regression:** An identical seed produces a different NAV, or a subscription mints net value.

## Resolved / now-fixed (removed from open findings)

- **RESOLVED-S1 — All four feeds are live and coverage-scoped.** `SUBSCRIPTION_CATALOG:32-85` publishes ids, prices, 365-day terms, noise multipliers and `coveredSourceIds`; `createActiveSubscription:103-120` records the expiry; `adviceSubscriptionMultiplier:245-280` returns 1 for an uncovered source and filters by `coveredSourceIds`. *(source-verified)*
- **RESOLVED-S2 — Lag and visit cost are coverage-scoped and wired.** `advisedVisitCostCents:165-175` waives a covered source's fee; `advisedLagDays:183-197` takes the largest covered reduction; both are called by `get_advice` (`info-advice.ts:354,393,456`). *(source-verified)*
- **RESOLVED-S3 — Duplicate active purchase and truth disclosure are handled.** `hasActiveSubscription:139-147` is enforced in `subscribe` with `ALREADY_ACTIVE` (`info-economy.ts:437-449`); feeds never disclose hidden advice truth, only noisy bounded observations. *(source-verified)*

## Verdict-level limitation

No fixed-seed dispatcher run, `bun test`, check chain or model provider was authorized. Source arithmetic proves the catalog prices (18,000–60,000¢), 365-day terms and fee/lag/noise effects, not a season-level return per feed.
