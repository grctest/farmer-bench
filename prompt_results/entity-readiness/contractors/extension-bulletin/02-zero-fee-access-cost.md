# Stage 2 — Zero-fee access and real cost

Scope: `extension_bulletin` must pass the cash gate at 0¢ without a
subscription, yet still charge 0.25 owner-hours and apply the 3-day lag.

Evidence class: **source-verified**. Runtime probe: not performed.

## Cash gate

`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`:

- `visitCostCents = advisedVisitCostCents(source.id, source.costCents,
  info.subscriptionRecords, current)` (line ~498);
  `advisedVisitCostCents` (`info-subscriptions.ts` line 176) returns
  `source.costCents` (0) when not covered.
- The cash guard is `if (visitCostCents > 0 && state.finance.cashCents <
  visitCostCents)` (line 520). At 0¢ it is skipped, so a negative-cash farm can
  still read the bulletin.
- The ledger posting is skipped when `visitCostCents <= 0` (line 667:
  `visitCostCents <= 0 ? state.ledger : postLedgerEntry(...)`).

Confirmed by committed artifact
`tests/unit/midfixes-contract-advice.test.ts` ("zero-cost reads ignore negative
cash", lines 63–78), which asserts `free.code === 'OK'`, no ledger posting and
`adviceOwnerHoursToday > 0` for `extension_bulletin` on negative cash.

## Owner-hour charge

- `chargeAdviceHours(state, source.ownerHours)` (line 736) increments
  `wellbeing.workedHoursToday` and `infoNetwork.adviceOwnerHoursToday` by 0.25
  (`market-advice.ts` line 204).
- The 16-hour daily guard uses `adviceOwnerHoursToday(state)` (line 531) and
  returns `NO_OPERATOR` above 16 h.

## Lag

- `lagDays = advisedLagDays(source.lagDays, ...)` (line 571) resolves to 3 with
  no covering subscription (`info-subscriptions.ts` line 194).
- A market-topic read stages a `PendingAdviceRequest` with
  `dueAt = addInfoDays(current, 3)` (`makePendingAdviceRequest`,
  `market-advice.ts` line 346) and returns `decisionUsable: false`.

## Gate: executed — PASS (core) / PARTIAL (lag delivery)

`EB-06` (Medium): delivery is one day late on the live tick (`completedClock`
only reaches `dueAt` on the following night), so a day-D extension read is
first resolvable on day D+4, not D+3.

## Open items

- `EB-04` (High): `adviceOwnerHoursToday` never resets — the 0.25 h charge
  accumulates across the whole season and blocks reads after 64 total.
- `EB-02` (Medium): the per-read 0.25 h is published, but no cumulative
  owner-hour total or remaining budget is surfaced in `get_advice` or
  `buildObservation`.
