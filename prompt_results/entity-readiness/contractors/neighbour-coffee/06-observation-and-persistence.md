# Stage 6 — Observation and persistence

Verify `AdviceRead` is persisted with the source id, day and bounded advice, and
that `buildObservation` discloses the lag, cost and next enabling tool.

Evidence class for every claim on this page: **source-verified**. No runtime
probe.

## Result

**Pass with caveats.** The read is persisted, bounded, re-projected through the
observation and carries expiry alerts; the lag is disclosed per pending request.
Two caveats: opening observations do not include the `info` slice until
`infoNetwork` exists (`NC-10`), and the owner-hour counter that persists
alongside the read never resets (`NC-04`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Read persisted with source id/day/value | pass | `info-advice.ts` line 653 builds `AdviceRead {id, sourceId, topic, subjectId?, value, errorBand, observedAt, expiresAt, minTempC?, recommendation?}`; `recordAdviceRead` (info-state.ts line 243) replaces the same id and caps at `MAX_ADVICE_READS = 16` |
| Id does not leak the seed | pass | `adviceReadId` (info-state.ts line 230) uses `canonicalHash({domain, seed})` token plus year-day-source-topic |
| Bounded advice | pass | `value`/`errorBand` come from `adviceObservation`; observation contains no hidden `truth` |
| Survives the tick | pass | state flows through `runTick` (`tick.ts#runTick`) and is asserted by `assertStateInvariants` on the next tool call |
| Invariants | pass | `assertAdviceState` (invariants-extra.ts line 1683) checks key/pending caps, duplicate keys, pending composite ids, delivered signal shape, non-negative counters; `assertInfoNetworkExtendedState` checks `adviceReads` cap/dates/minTempC range |
| Observation discloses the read | pass (after first read) | `buildObservation` `info.adviceReads` (observe.ts line 5742) publishes `sourceId, topic, value, errorBand, unit, observedAt, ageDays, expiresAt, deliveredLagDays, chargedCostCents, lagDays/costCents/ownerHours, accuracy, bias, confidence, questionFit, outcomeToDate` |
| Observation discloses lag | pass | `info.pendingAdvice` lists `requestedAt, dueAt, signalRef, expiresAt, costCents, ownerHours`; `adviceReads[].deliveredLagDays` |
| Observation discloses cost | pass | `chargedCostCents: 0` and `costCents: 0` beside `ownerHours: 0.25` |
| Observation discloses next tool | pass | `info.enablingTool: 'get_advice'` (observe.ts ~5810) |
| Expiry alerts | pass | `adviceAlerts` (info-state.ts line 281) + `observe-alerts.ts` lines 3450-3515: stale read alert, refreshing-soon alerts, and expired delivered-signal alerts, each naming `get_advice` |
| Opening observation discloses profile | **fail** | `buildObservation` sets `infoView` only when `state.extendedSystems?.infoNetwork !== undefined` (observe.ts line 5632); `buildStartingState` has no `infoNetwork` (scenario.ts line 795 only seeds `wellbeing`), so the first observation has no `info` slice until `get_advice` or another info tool writes them (**NC-10**) |

## Duplicate/eviction semantics

- `adviceRequestKeys` caps at `MAX_PENDING_ADVICE = 24` via `.slice(-MAX_PENDING_ADVICE)`.
- `deliveredSignals` map caps at `MAX_DELIVERED_ADVICE_SIGNALS = 24`, oldest key evicted.
- `adviceReads` caps at 16, oldest evicted (`recordAdviceRead`).
- `assertAdviceState` throws on repeated keys or repeated pending composite ids.

## Findings

- `NC-10` (Low) — advice profile missing from the opening observation.
- `NC-04` (High) — the persisted owner-hour counter never resets.
