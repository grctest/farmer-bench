# Stage 6 — Observation and persistence

Scope: verify `AdviceRead` persists source id, day and bounded advice, and
`buildObservation` discloses the lag, cost and next enabling tool.

Evidence class: **source-verified**. Runtime probe: not performed.

## Persistence

`AdviceRead` (`info-state.ts` line 178) stores: `id`, `sourceId`, `topic`,
optional `subjectId`, `value`, `errorBand`, `observedAt`, `expiresAt`, optional
`minTempC`, optional `recommendation`.

- `get_advice` writes the read via `recordAdviceRead(info.adviceReads, read)`
  (line 776). `recordAdviceRead` dedupes by id and keeps at most
  `MAX_ADVICE_READS = 16` (`info-state.ts` line 208).
- `observedAt = current` (day), `expiresAt = addInfoDays(current,
  ADVICE_FRESHNESS_DAYS)`.
- `AdviceRead` does **not** persist `lagDays`; the observation recomputes
  `deliveredLagDays` from the catalog and active subscriptions at read time
  (`observe.ts` line 5792).
- `activeAdviceReads` filters expired reads; `adviceAlerts` warns within
  `ADVICE_FRESHNESS_WARNING_DAYS = 2` and names `get_advice`.

## Observation

`buildObservation`'s `info` slice (`observe.ts` lines 5632–5842) discloses:

- `adviceSources[]` with `id`, `kind`, `accuracy`, `bias`, `biasScore`,
  `qualityMultiplier`, `costCents`, `lagDays`, `ownerHours`,
  `sellsRecommendation`;
- `adviceReads[]` with `sourceId`, `topic`, `value`, `errorBand`, `unit`,
  `observedAt`, `ageDays`, `expiresAt`, `deliveredLagDays`,
  `chargedCostCents`, `confidence`, `questionFit`, optional `outcomeToDate`;
- `pendingAdvice[]` with `signalRef`, `requestedAt`, `dueAt`, `expiresAt`,
  `costCents`, `ownerHours`;
- `enablingTool: 'get_advice'`.

The write path also persists `adviceRequestKeys`, `pendingAdviceRequests`,
`weatherSignalRequests`, `adviceVisits`, `adviceOwnerHoursToday`; all are
validated by `assertAdviceState` (`invariants-extra.ts` line 1682) and survive
the tick.

## Gaps

- `EB-04` (High): `adviceOwnerHoursToday` is never reset between days.
- `EB-08` (Low): before the first read, `infoNetwork` is undefined, so the
  opening observation has no `info` slice and no advice profiles.
- `EB-10` (Low): per-read state does not retain the lag at which it was bought
  (`deliveredLagDays` is recomputed).

## Gate: settled and durable — PASS (persistence), PASS (observation)
