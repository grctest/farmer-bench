# Findings and fixes - `neighbour_coffee`

Scope: the single free advice source. Evidence classes: source-verified (read from current
source), source-derived arithmetic, committed-artifact, historical. No runtime probe.

Counts: **2 High, 5 Medium, 2 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| NC-04 | High | Owner-hour counter never resets; 16 h/day cap becomes a lifetime cap | New |
| NC-07 | High | Realized directional correctness is 100%, not published 55% | New |
| NC-01 | Medium | 100 bps sale cap bounds price-advice value | Retained |
| NC-02 | Medium | Owner-hour cost has no economic readout | Retained |
| NC-03 | Medium | Entity profitability not establishable source-only | Retained |
| NC-05 | Medium | Weather topics skip the published lag and never become decision-usable | New |
| NC-06 | Medium | Full pending queue silently evicts a charged request | New |
| NC-08 | Low | `subscriptionWaiver` true for an inherently free source | New |
| NC-09 | Low | `coveredBySubscription` true for an inherently free source | New |

## NC-04 (High) - per-day owner-hour counter is cumulative

- File/symbol: `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` (168-172),
  `#chargeAdviceHours` (175-199); writer `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (704-705);
  reset of the other input `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (436).
- Why it matters: after 64 reads the 16 h guard at `info-advice.ts` 498-509 returns `NO_OPERATOR`
  forever, so the source's loop dies mid-season and a second season starts exhausted.
- Fix: scope the seam to the clock day (reset at Night or store `adviceHoursDay`) and assert the
  scope in `src/farmbench/engine/state/invariants-extra.ts#assertInfoNetworkState`.
- Positive regression: 64 reads over 64 days all succeed.
- Negative regression: 65 reads on one day -> the 65th returns `NO_OPERATOR`.

## NC-07 (High) - published accuracy does not describe the read distribution

- File/symbol: `src/farmbench/engine/info-network.ts#adviceObservation` (445-484),
  `#adviceQualityMultiplier` (506-514), `AdviceSource.accuracy` doc (28-29).
- Why it matters: for `neighbour_coffee` the multiplier `1.08 + draw*0.45*fidelity*1.15` lies in
  [0.837, 1.323], so the sign always matches truth; the agent is told 0.55. The same envelope
  argument applies to every source.
- Fix: make a seeded miss actually able to flip direction at rate `1 - accuracy`, or rename the
  field to a noise-scale parameter and publish the realized envelope.
- Positive regression: fixed seed, 1,000 draws, share of non-negative values ~0.55 for this source.
- Negative regression: `herd_veterinarian` (0.9) ~0.9 and all values inside the error band.

## NC-05 (Medium) - weather topics get no lag and no decision signal

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (647-679);
  frost gate consumer `src/farmbench/tools/registry-work-orders.ts` (676-697).
- Why it matters: the source publishes `lagDays: 1`; a weather read charges 0.25 h but never
  delivers a decision-usable signal, unlike a market-topic read.
- Fix: stage weather requests for all sources (source lag/accuracy), or reject weather topics for
  sources that do not cover them and do not charge hours.
- Positive regression: neighbour frost read stages `dueAt = D+1`.
- Negative regression: market-topic read still dedupes and stages exactly one request.

## NC-06 (Medium) - pending queue eviction loses charged work

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (706-713);
  `src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE` (56).
- Why it matters: at 24 pending, one more read silently drops the oldest staged signal after
  charging owner hours.
- Fix: pre-charge `ADVICE_QUEUE_FULL` guard (or refund on eviction).
- Positive regression: 24 pending + 1 -> `ADVICE_QUEUE_FULL`, no charge.
- Negative regression: 23 pending + 1 -> delivered at `dueAt`.

## NC-08 (Low) - `subscriptionWaiver` label

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (737).
- Fix: report `subscriptionWaiver` only for a real covering subscription waiver; add
  `freeSource`.
- Positive regression: neighbour read -> `subscriptionWaiver: false`, `freeSource: true`.
- Negative regression: analyst with `market_news` -> `subscriptionWaiver: true`.

## NC-09 (Low) - `coveredBySubscription` label

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (370-376).
- Fix: derive from an actual covering active subscription.
- Positive regression: neighbour, no subscriptions -> `false`.
- Negative regression: analyst with `market_news` -> `true`.
