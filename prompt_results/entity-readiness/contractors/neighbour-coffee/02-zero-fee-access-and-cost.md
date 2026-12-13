# Stage 2 - Zero-fee access and real cost

Verdict: **Partially functional**.

## Claim under test

`neighbour_coffee` passes the cash gate at 0 cents without a subscription, but still charges
0.25 owner-hours and applies the 1-day lag; a "free" source that is truly costless is a finding.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cash gate is skipped for a 0-cent read | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 487-497: `if (visitCostCents > 0 && cash < visitCostCents)`; `visitCostCents` from `advisedVisitCostCents` (445-450) | source-verified |
| Negative cash does not block the read | same predicate (no cash floor when cost is 0) | source-verified |
| No subscription is required | `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (176-186): no covering subscription for `neighbour_coffee` in `SUBSCRIPTION_CATALOG` (32-85), source cost is already 0 | source-verified |
| 0.25 owner-hours are charged | `chargeAdviceHours` call at 681-692; `src/farmbench/engine/market-advice.ts#chargeAdviceHours` (175-199) adds to `wellbeing.workedHoursToday` and the `infoNetwork` seam | source-verified |
| 16 h/day guard exists | 498-509 compares `adviceOwnerHoursToday(state)` + `source.ownerHours` to 16 | source-verified |
| No cash ledger entry is posted at 0 cents | 627-646: `visitCostCents <= 0 ? state.ledger : postLedgerEntry(...)` | source-verified |
| 1-day lag is applied to the staged signal | `advisedLagDays` (538-543) -> `makePendingAdviceRequest` dueAt (market-advice.ts 317-355); see stage 4 for the weather exception | source-verified |

## Findings

### NC-04 (High) - the per-day owner-hour counter never resets, so the 16 h/day guard becomes a lifetime cap

`src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` (168-172) returns
`max(wellbeing.workedHoursToday, infoNetwork.adviceOwnerHoursToday)`. `wellbeing.workedHoursToday`
is reset to 0 each Night (`src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`,
line 436), but the `infoNetwork.adviceOwnerHoursToday` seam is only ever increased
(`chargeAdviceHours` 195; handler write at info-advice.ts 704-705) and is never reset or pruned
(grep over `src` finds no other writer). After 64 neighbour-coffee reads (16 h / 0.25 h) the seam
is 16 and every later read returns `NO_OPERATOR`, permanently, for the rest of the run. A
365-day daily reader is locked out around day 64.

Fix: reset the seam (or key it by day, e.g. `adviceHoursDay`) at the Night rollover in
`src/farmbench/engine/market-advice.ts` (or in `advanceAdviceNight`), and add an invariant that
`adviceOwnerHoursToday <= 24` and is scoped to the current clock day.

Positive regression: 64 reads spread over 64 days each succeed. Negative regression: the 65th
read on one day returns `NO_OPERATOR` with the charged total in `data`.

### NC-08 (Low) - `subscriptionWaiver` is reported true for an inherently free source

`info-advice.ts` 737: `subscriptionWaiver: visitCostCents === 0`. For `neighbour_coffee` this is
true although no subscription exists and nothing was waived - the source is free by profile.
Fix: report `subscriptionWaiver` only when a covering active subscription actually waived a
positive published cost; otherwise report `freeSource: true`.
Positive regression: neighbour read -> `subscriptionWaiver: false`, `freeSource: true`.
Negative regression: market analyst with `market_news` -> `subscriptionWaiver: true`.

## Retained caveat

NC-02 (Medium): the owner-hour charge is real but unobservable economically; the readout does not
value an owner hour, so an agent cannot compare it with cash alternatives. Retained from the
prior audit; still true in current source.
