# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: weather-topic advice stages a decision signal only from one source

- Where: `src/farmbench/tools/registry/info-advice.ts` builds `weatherPending` only when `weather !== null && source.id === 'paid_weather_service'` (lines ~666–680); `staged = pending ?? weatherPending`.
- Why it matters: every weather topic (`weather`, `heat`, `cold`, `storm`, `frost`) can be bought from any source at that source's fee (e.g. herd_veterinarian 25,000, market_analyst 50,000), but for any source other than `paid_weather_service` nothing is staged, so the read stays `decisionUsable: false` forever and the "only the delayed signal is decision-usable" contract is unfulfillable. The work-order gate consumes delivered storm/heat signals and retained reads, so the agent paid for nothing usable.
- Fix: stage a pending weather signal for every source that supports a weather topic (drop the `paid_weather_service` restriction, or refuse weather topics for non-weather sources with an enabling tool), and keep the source-specific lag/fidelity.

## F2 — LOW: subscription cost is expensed although it is a 365-day prepayment

- Where: `src/farmbench/tools/registry/info-economy.ts` subscribe handler calls `payCash(...)` with the default `professional_fees` account (`src/farmbench/tools/registry/info-common.ts#payCash`), while `createActiveSubscription` records a 365-day term.
- Why it matters: the unexpired service has value that the balance sheet never carries; a mid-year snapshot understates assets and profit is front-loaded.
- Fix: post to `prepaid_expenses` at purchase and amortise to `professional_fees` nightly (or at least disclose the treatment in `information-programs.md`).

## F3 — LOW: the observation's `noiseMultiplier` is not the per-read fidelity

- Where: `src/farmbench/engine/observe.ts` line 4137 calls `subscriptionNoiseMultiplier(records, current)` without `kinds`, so it multiplies every active subscription; an advice read uses `adviceSubscriptionMultiplier` (`info-subscriptions.ts` lines 256–296), which counts only subscriptions covering that source.
- Why it matters: with all four subscriptions the observation says 0.15 while an uncovered read gets 1.0; an agent may over-value a read.
- Fix: publish the per-source multipliers under distinct names (as `get_subscriptions` already does) and label the aggregate as `portfolioNoiseMultiplier`.

## F4 — LOW: lag reductions do not stack

- Where: `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` reduces by the maximum, not the sum, of covering subscriptions' `lagReductionDays`.
- Fix: if stacking is intended, sum and clamp; if not, say so in the catalog description so an agent does not buy a second covering subscription for timeliness.

## Suspected seam verdict

The suspected cosmetic seam is **not confirmed**: subscriptions really change the noise scale, the delivery day and the fee charged, and those reach persisted readings and bounded decisions. The real gap is F1 (weather signals from non-weather sources) and the naming/accounting issues.
