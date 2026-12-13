# Stage 2 - Zero-fee access and real cost

Verdict: **Partially functional**.

## Claim under test

`extension_bulletin` passes the cash gate at 0 cents without a subscription, but still charges
0.25 owner-hours and applies the 3-day lag.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 0-cent read skips the cash gate | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 487-497 (`visitCostCents > 0 && cash < visitCostCents`); `visitCostCents` from `advisedVisitCostCents` (445-450) | source-verified |
| No subscription needed | `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (176-186); `SUBSCRIPTION_CATALOG` (32-85) covers no extension source | source-verified |
| 0.25 owner-hours charged | 681-692 `chargeAdviceHours`; `src/farmbench/engine/market-advice.ts#chargeAdviceHours` (175-199) | source-verified |
| 16 h/day guard | 498-509 | source-verified |
| No cash ledger entry | 627-646 | source-verified |
| 3-day lag on staged signals | `advisedLagDays` (538-543) -> `makePendingAdviceRequest` (market-advice.ts 317-355), `dueAt = D + 3` | source-verified |

## Findings

### EB-04 (High) - the per-day owner-hour counter never resets, so the 16 h/day guard becomes a lifetime cap

`src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` (168-172) takes
`max(wellbeing.workedHoursToday, infoNetwork.adviceOwnerHoursToday)`. The wellbeing counter resets
each Night (`src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`, 436), but the
`infoNetwork` seam only ever grows (`chargeAdviceHours` 195; handler 704-705) and is never reset.
After 64 reads the seam is 16 and every later read returns `NO_OPERATOR` permanently. The 3-day
lag makes this worse: a year of weekly reads still exhausts the budget and there is no recovery.

Fix: scope the seam to the clock day (reset at Night or key it by day) in
`src/farmbench/engine/market-advice.ts`, and assert the scope in
`src/farmbench/engine/state/invariants-extra.ts#assertInfoNetworkState`.

Positive regression: 64 reads over 64 days all succeed. Negative regression: the 65th read on a
single day returns `NO_OPERATOR`.

### EB-08 (Low) - `subscriptionWaiver` is true although nothing was waived

`info-advice.ts` 737: `subscriptionWaiver: visitCostCents === 0`. The extension source is free by
profile and has no covering subscription. Fix: distinguish an inherent free source from an
actual subscription waiver. Positive: extension read -> `subscriptionWaiver: false`,
`freeSource: true`. Negative: analyst with `market_news` -> `subscriptionWaiver: true`.

## Retained caveat

EB-02 (Medium): owner-hour cost has no economic readout; an agent cannot price 0.25 h against the
3-day delay. Retained from the prior audit; still true.
