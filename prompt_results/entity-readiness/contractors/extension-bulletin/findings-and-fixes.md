# Findings and fixes - `extension_bulletin`

Scope: the single free extension advice source. No runtime probe.
Counts: **2 High, 5 Medium, 2 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| EB-04 | High | Owner-hour counter never resets; 16 h/day cap becomes a lifetime cap | New |
| EB-05 | High | Realized directional correctness is 100%, not published 78% | New |
| EB-01 | Medium | 100 bps sale cap bounds price-advice value | Retained |
| EB-02 | Medium | Owner-hour cost has no economic readout | Retained |
| EB-03 | Medium | Entity profitability not establishable source-only | Retained |
| EB-06 | Medium | Weather topics skip the published 3-day lag and never become decision-usable | New |
| EB-07 | Medium | Full pending queue silently evicts a charged request | New |
| EB-08 | Low | `subscriptionWaiver` true for an inherently free source | New |
| EB-09 | Low | `coveredBySubscription` true for an inherently free source | New |

## EB-04 (High) - per-day owner-hour counter is cumulative

- File/symbol: `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` (168-172),
  `#chargeAdviceHours` (175-199); writer `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (704-705);
  reset of the other input `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (436).
- Why: after 64 reads the guard at `info-advice.ts` 498-509 returns `NO_OPERATOR` forever.
- Fix: scope the seam to the clock day and assert it in
  `src/farmbench/engine/state/invariants-extra.ts#assertInfoNetworkState`.
- Positive regression: 64 reads over 64 days succeed.
- Negative regression: 65 reads on one day -> the 65th returns `NO_OPERATOR`.

## EB-05 (High) - published accuracy does not describe the read distribution

- File/symbol: `src/farmbench/engine/info-network.ts#adviceObservation` (445-484),
  `#adviceQualityMultiplier` (506-514), `AdviceSource.accuracy` doc (28-29).
- Why: the multiplier `1.02 + draw*0.22*fidelity*1.45` lies in [0.7775, 1.2625], so the sign
  always matches truth while the agent is told 0.78.
- Fix: implement a seeded direction miss at rate `1 - accuracy`, or rename/re-document the field.
- Positive regression: fixed seed, 1,000 draws, non-negative share ~0.78.
- Negative regression: `herd_veterinarian` (0.9) ~0.9, all values inside the band.

## EB-06 (Medium) - weather topics get no lag and no decision signal

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (647-679);
  frost gate `src/farmbench/tools/registry-work-orders.ts` (676-697).
- Fix: stage weather requests for all sources, or reject weather topics for uncovered sources
  and skip the hour charge.
- Positive regression: extension frost read stages `dueAt = D+3`.
- Negative regression: market-topic read still dedupes and stages one request.

## EB-07 (Medium) - pending queue eviction loses charged work

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (706-713);
  `src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE` (56).
- Fix: pre-charge `ADVICE_QUEUE_FULL` guard (or refund on eviction).
- Positive regression: 24 pending + 1 -> `ADVICE_QUEUE_FULL`, no charge.
- Negative regression: 23 pending + 1 -> delivered at `dueAt`.

## EB-08 (Low) - `subscriptionWaiver` label

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (737).
- Fix: only report a waiver for a real covering subscription; add `freeSource`.
- Positive regression: extension read -> `subscriptionWaiver: false`, `freeSource: true`.
- Negative regression: analyst with `market_news` -> `subscriptionWaiver: true`.

## EB-09 (Low) - `coveredBySubscription` label

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (370-376).
- Fix: derive from an actual covering active subscription.
- Positive regression: extension, no subscriptions -> `false`.
- Negative regression: analyst with `market_news` -> `true`.
