# Stage 5 — Booking, lead time and capacity

## Question

Are advice requests idempotent by day/topic? Is the 1-day lag counted in
integer days through `runTick`? Is there invented analyst capacity? Can a
duplicate request double-charge the 50,000 ¢ fee? Are 0.25 owner-hours really
deducted?

## Result

Gate **Executed: pass**. Gate **Repeatable: partial** (pending-cap eviction,
F3). Evidence class: `source-verified`.

### Idempotency

- `adviceRequestKey(sourceId, topic, current, subjectId)` returns
  `<year>:<day>:<sourceId>:<topic>[:<subject>]`
  (`src/farmbench/engine/market-advice.ts`).
- `info.adviceRequestKeys` is consulted before the cash check and the ledger
  posting; a repeat returns `DUPLICATE_ADVICE_REQUEST` with `state` unchanged
  (the returned state is the input state, not the charged one).
- Distinct topics or distinct crop days legitimately charge again
  (`0:1:market_analyst:price` vs `0:1:market_analyst:yield`).
- Keys are capped at `MAX_PENDING_ADVICE = 24` (`slice(-24)`); see F3.

### Lag is integer days on the 365-day clock

- `addInfoDays` converts `yearIndex * 365 + day - 1 + days` and wraps
  correctly at day 365.
- `compareInfoDates` compares absolute days, so a request near the year
  boundary still resolves on the intended date.
- `advanceAdviceNight` runs inside the `finance` Night tick
  (`src/farmbench/engine/finance-system.ts`), filtering requests with
  `compareInfoDates(request.dueAt, current) <= 0`.
- Note the one-day observability offset: `runTick` passes the *completed*
  clock to systems, so a request with `dueAt = d + 1` is resolved at the end
  of day `d + 1` and first appears in state at the start of day `d + 2`.
  See F1.

### Capacity

- There is no invented analyst appointment capacity or queue: the only
  gate is the shared owner-hour budget.
- `chargeAdviceHours(state, 0.25)` writes both
  `extendedSystems.wellbeing.workedHoursToday` and
  `infoNetwork.adviceOwnerHoursToday`; `adviceOwnerHoursToday(state)` is
  `max(wellbeing.workedHoursToday, info.adviceOwnerHoursToday)` so legacy
  states still count.
- `get_advice` refuses with `NO_OPERATOR` when
  `workedHoursToday + source.ownerHours > 16`.
- `ownerHoursForState` (`scheduler/capacity.ts`) reads the same
  `wellbeing.workedHoursToday`, so the 0.25 h is not a separate free pool: it
  reduces the farm's daily owner-hour capacity.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Duplicate by day/topic/source rejected before charge | `info-advice.ts` + `adviceRequestKey` | source-verified | pass |
| Distinct topics/days charge again | key includes topic and day | source-verified | pass |
| Integer-day lag across year boundary | `addInfoDays`, `compareInfoDates` | source-verified | pass |
| No invented capacity | no queue/appointment state; owner-hours only | source-verified | pass |
| 0.25 owner-hours deducted | `chargeAdviceHours`, `ownerHoursForState` | source-verified | pass |
| Duplicate cannot double-charge after 24 purchases | keys evicted at 24 | source-verified | **fail for >24 (F3)** |
| Paid pending request cannot be evicted | `slice(-MAX_PENDING_ADVICE)` | source-verified | **fail at cap (F3)** |

## Trace record

- Public tool: `get_advice` (purchase).
- Handler: `infoAdviceToolEntries`.
- Engine mutation: `adviceRequestKeys`, `pendingAdviceRequests`,
  `adviceOwnerHoursToday`, `wellbeing.workedHoursToday`, `adviceVisits`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Invariant: `invariants-extra.ts#assertAdviceState` caps key/pending arrays
  at 24 and rejects duplicates.
- Ledger: fee posted only once per accepted request.
- Evidence: `source-verified`; no runtime probe.

## Status

Passing for the normal single-request path; the bounded dedupe/pending
windows are a real defect at high volume (F3).

