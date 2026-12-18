# Stage 2 - Zero-fee access and real cost

**Question:** does `neighbour_coffee` pass the cash gate at 0 cents without a subscription, while still
charging 0.25 owner-hours and applying the 1-day lag?

**Run record:** seed `farmbench-audit-neighbour-coffee-2026`, ruleset `realism_v1`, opening scenario
`standard`, horizon 365 days / 1,460 ticks. **Runtime not re-probed.**

## Evidence matrix

| # | Gate / check | Expected | Observed in current source | Class | Verdict |
|---|---|---|---|---|---|
| 1 | R: cash gate at 0 cents | free read allowed even with negative cash | `visitCostCents = advisedVisitCostCents(...)` is 0; the gate is `if (visitCostCents > 0 && state.finance.cashCents < visitCostCents)`, so it is skipped (`info-advice.ts`) | source-verified | Pass |
| 2 | R: no subscription gate | access without a subscription | `get_advice` has no subscription predicate; `adviceSubscriptionMultiplier` returns 1 when nothing covers the source | source-verified | Pass |
| 3 | Real cost: owner hours charged | 0.25 h per read | `chargeAdviceHours(state, source.ownerHours)` writes `+0.25` to `extendedSystems.wellbeing.workedHoursToday` and to `infoNetwork.adviceOwnerHoursToday` (`src/farmbench/engine/market-advice.ts#chargeAdviceHours`) | source-verified | Pass |
| 4 | Real cost: hours are consequential | shared daily budget and Night wellbeing | `wellbeing.workedHoursToday` is read by `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` and consumed by `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (resets to 0 at Night) | source-verified | Pass |
| 5 | Real cost: daily budget is honest | resets each day | `adviceOwnerHoursToday` is `max(wellbeing.workedHoursToday, infoNetwork.adviceOwnerHoursToday)`; the info seam is never reset - not by the Night labour pass, not at the year boundary (`info-state.ts`, `market-advice.ts`; only writers are `chargeAdviceHours` and the handler) | source-verified | **Fail - NC-04** |
| 6 | Real cost: cap authority | one published cap | handler compares against a literal `16`; the published owner-operator cap is `OWNER_OPERATOR_BANDS.maxHoursPerDay` = 12 (catalog `labour.json: owner_operator.max_hours_per_day`) and `src/farmbench/tools/registry/info-common.ts#MAX_OWNER_WORK_HOURS_PER_DAY` is 16 | source-verified | Drift - NC-16 |
| 7 | Lag: published 1-day lag applied | signal not usable before D+1 | for the seven market topics `makePendingAdviceRequest` sets `dueAt = current + 1`; for weather topics the request is staged only when `source.id === 'paid_weather_service'`, and for `equipment` nothing is staged | source-verified | **Partial - NC-10** |
| 8 | Lag: staleness noise scaled by lag | 1.15x at lag 1 | `stalenessMultiplier = 1 + lagDays * 0.15` (`info-advice.ts`) | source-verified | Pass |
| 9 | Disclosure: fee and hours labelled | free by cash, not by hours | result returns `costCents: 0`, `publishedCostCents: 0`, `ownerHours: 0.25`, `subscriptionWaiver: true` | source-verified | Partial - `subscriptionWaiver` is true with no subscription (NC-13) |
| 10 | Adjacent path: rumour briefing | ambient gossip is free | `get_observation` calls `seededBriefingRumours` and charges no cash or owner hours; this is a separate observation path, not a `get_advice` read | source-verified | Informational |

## Full trace

- **Public tool / action and exact schema:** `get_advice`; relevant arguments `source|sourceId|source_id`,
  `topic`, `crop_id`; closed hand-written schema (see stage 1).
- **Registration and availability predicate:** single entry, phase `'*'`, no state predicate.
- **Handler:** `info-advice.ts` - resolves `visitCostCents`, checks cash, checks owner hours, stages,
  charges.
- **Engine mutation:** `src/farmbench/engine/market-advice.ts#chargeAdviceHours`,
  `#adviceOwnerHoursToday`, `#resetAdviceVisitsForYear`; `src/farmbench/engine/ledger.ts#postLedgerEntry`
  only when `visitCostCents > 0` (never for `neighbour_coffee`).
- **Scheduler / Night caller:** Night labour pass `advanceOwnerWellbeingTick` reads and resets
  `wellbeing.workedHoursToday`; `src/farmbench/engine/finance-system.ts:185` delivers signals.
- **Persisted state and invariants:** `wellbeing.workedHoursToday` (reset nightly) and
  `infoNetwork.adviceOwnerHoursToday` (never reset), `adviceVisits`, `lastAdviceYearIndex`; validated by
  `assertAdviceState` (finite, non-negative) and `assertExtendedSubSeams` for wellbeing.
- **Observation / alert:** the info view publishes per-source `costCents` and `ownerHours`; the
  `get_advice` status lists all sources. The remaining budget itself is not published anywhere
  (`src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` exposes `adviceVisits`, not
  the hours).
- **Ledger / NAV settlement:** no ledger entry for `neighbour_coffee`; zero cash and zero NAV change.
  Owner hours affect capacity/fatigue, not NAV.
- **Exact source symbols:** `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`;
  `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday`, `#chargeAdviceHours`;
  `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`;
  `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents`, `#advisedLagDays`;
  `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`;
  `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The cash half is correct: a 0-cent read is not blocked by negative cash and needs no
subscription. The real-cost half is only partly true. Owner hours are charged and reach wellbeing, but
the 16-hour budget is backed by a counter that never resets, so the "daily" budget becomes a
run-lifetime budget after the first few days (NC-04). The published 1-day lag is applied only to market
topics (NC-10). The waiver label is misleading for every zero-cost source (NC-13).
