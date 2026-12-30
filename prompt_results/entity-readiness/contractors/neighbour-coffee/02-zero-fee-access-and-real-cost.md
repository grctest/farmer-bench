# Stage 2 — Zero-fee access and real cost

Verify `neighbour_coffee` passes the cash gate at 0¢ without a subscription but
still charges 0.25 owner-hours and applies the 1-day lag. A "free" source that is
truly costless would be a finding against the published profile.

Evidence class for every claim on this page: **source-verified**. No runtime
probe.

## Result

**Pass with qualification.** The cash gate is correctly bypassed at 0¢ and the
0.25 owner-hour charge is applied, but the owner-hour accounting is the shared,
never-reset counter (`NC-04`), and the 1-day lag is only applied to market
topics and delivered a day late in the live tick (`NC-08`, `NC-09`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| 0¢ passes the cash gate (even at negative cash) | pass | `info-advice.ts` gate is `if (visitCostCents > 0 && state.finance.cashCents < visitCostCents)`; `visitCostCents = advisedVisitCostCents('neighbour_coffee', 0, ...)` = 0, so the branch is skipped. Covered by committed-artifact `tests/unit/midfixes-contract-advice.test.ts` |
| No subscription required | pass | No subscription in `SUBSCRIPTION_CATALOG` lists `neighbour_coffee` in `coveredSourceIds`; `advisedVisitCostCents` returns 0 with no subscription |
| Owner-hours charged | pass | `chargeAdviceHours(..., source.ownerHours)` at `info-advice.ts` line 736 sets `wellbeing.workedHoursToday += 0.25` and `infoNetwork.adviceOwnerHoursToday += 0.25`; result echoes `ownerHours: 0.25` |
| Owner-hours can be refused | pass | guard at `info-advice.ts` line 531: `workedHoursToday + source.ownerHours > 16` → `NO_OPERATOR` with `workedHoursToday/requestedHours/limitHours`; `workedHoursToday = adviceOwnerHoursToday(state)` |
| Owner-hour accounting resets per day | **fail** | `market-advice.ts#adviceOwnerHoursToday` (line 197) returns `Math.max(wellbeing.workedHoursToday, infoNetwork.adviceOwnerHoursToday)`. `wellbeing.workedHoursToday` resets to 0 at night (`labor-system.ts:452`), but the `infoNetwork` seam is never reset anywhere in `src/` (**NC-04**) |
| Lag applied (market topics) | pass in config, off in live tick | `advisedLagDays(1, ...)` = 1 (no covering subscription) and `makePendingAdviceRequest` sets `dueAt = addInfoDays(current, 1)`; `advanceAdviceNight` is called from `finance-system.ts` at line 183 with `completedClock` (pre-advance), so delivery lands one day later (**NC-08**) |
| Lag applied (weather/equipment topics) | **fail** | `pending = marketTopic ? ... : null` and `weatherPending = weather !== null && source.id === 'paid_weather_service' ? ... : null` (`info-advice.ts` lines 690-733). A `neighbour_coffee` weather/heat/cold/storm/frost/equipment read is never staged, so `lagDays` is never consumed and no decision-usable signal exists for those topics (**NC-09**) |
| No hidden cash cost | pass | `ledger = visitCostCents <= 0 ? state.ledger : postLedgerEntry(...)`; no ledger posting for the 0¢ read |
| Real owner cost visible to agent | pass (but see NC-02) | result publishes `ownerHours: 0.25`; `buildObservation.adviceReads` publishes `ownerHours` and `chargedCostCents: 0` |

## Fixed-seed arithmetic (source-derived, not runtime-probed)

`seed = nc-audit-2026`, opening `buildStartingState`, `yearIndex 0`, 1 read/day
(full framing in README):

- 1 read/day × 0.25 h = 0.25 h/day → 91.25 owner-hours over 365 days.
- The 16-hour guard uses the **cumulative** seam → after 64 reads (16.0 h) the
  65th read returns `NO_OPERATOR` on every subsequent day, for the rest of the
  season. A 365-day daily read loop is therefore impossible as implemented.
- Cash impact of all 365 reads: 0¢ (no ledger entry).

## Call trace (source-verified)

1. `get_advice` handler: `source = adviceSource('neighbour_coffee')`.
2. `visitCostCents = advisedVisitCostCents(source.id, source.costCents, info.subscriptionRecords, current)` → 0.
3. Cash gate skipped (`visitCostCents > 0` false).
4. Owner-hour guard: `adviceOwnerHoursToday(state) + 0.25 > 16`.
5. `lagDays = advisedLagDays(1, ...)` → 1; `stalenessMultiplier = 1 + 1*0.15`.
6. `chargeAdviceHours` mutates `wellbeing.workedHoursToday` and
   `infoNetwork.adviceOwnerHoursToday`.
7. `adviceRequestKeys` records the per-day dedupe key.

## Findings

- `NC-04` (High) — owner-hour counter never resets.
- `NC-08` (Medium) — lag delivered one day late in the live tick.
- `NC-09` (Medium) — lag not applied to neighbour weather/equipment reads.
- `NC-02` (Medium) — owner-hour charge has no cash/ledger/NAV or per-read
  accounting beyond the shared counter.

