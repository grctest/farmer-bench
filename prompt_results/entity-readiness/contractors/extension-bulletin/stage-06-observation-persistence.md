# Stage 6 — Observation and persistence

## Stage verdict

**Partially functional.** `AdviceRead` is persisted with source/day/bounded advice and validated by invariants, and a stale-read alert names the enabling tool; but `buildObservation` omits the lag, cost, accuracy/bias and pending due-day.

## Persona question

Is the read durable across a tick/year boundary and visible in the observation, including its lag, cost and next enabling tool?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice adviceReadId`/`read_id` read in handler `info-advice.ts:218,230` but absent from provider schema `input-schema-fallbacks.json` | source-verified |
| Registration / availability predicate | single phase-`*` entry `info-advice.ts:201-212` | source-verified |
| Handler | `AdviceRead` built `:468-480`, persisted `recordAdviceRead` `:546`; stale-check `staleRead` `:180-198` | source-verified |
| Engine mutation | `recordAdviceRead` `info-state.ts:229-237` (cap 16, replaces same-day id) | source-verified |
| Scheduler / Night caller | `runTick` `tick.ts:99-104`; `assertStateInvariants` `:102-104` | source-verified |
| Persisted state + invariants | `AdviceRead` shape `info-state.ts:173-189`; `assertSensingMarketingWaterState` `invariants-sensing-marketing-water.ts:590-607`; `assertAdviceState` `invariants-extra.ts:1126` | source-verified |
| Observation / alert | `info.adviceReads` `observe.ts:1753-1772,2281-2290`; stale alert `observe-alerts.ts:1579-1601`; signal view `observe-views.ts:1177` | source-verified |
| Ledger / NAV settlement | no fee posting for free source `info-advice.ts:481-484` | source-verified |
| Exact source symbols | `AdviceRead`, `adviceReadId`, `recordAdviceRead`, `activeAdviceReads`, `buildObservation`, `adviceSignalView` | source-verified |

## Full trace

**Persistence.** `AdviceRead` (`info-state.ts:173-189`) stores `id` (derived from seed/year-day/source/topic by `adviceReadId`, `:219-227`), `sourceId`, `topic`, `value`, `errorBand`, `observedAt`, `expiresAt`, plus optional `minTempC`/`recommendation`. `recordAdviceRead` replaces same-day reads and caps retention at `MAX_ADVICE_READS=16` (`:204-237`). The handler persists it at `info-advice.ts:546`. Invariants validate id/source/topic/value/band/dates on every tick (`invariants-sensing-marketing-water.ts:590-607`, called from `invariants.ts:162`) and bound the pending/signal collections (`invariants-extra.ts:1126-1185`, called from `invariants.ts:152`). Survives a tick **source-verified**; a second-season/year-boundary replay is **not runtime-probed**.

**Observation.** `buildObservation` exposes `info.adviceReads` as `{id, sourceId, topic, expiresAt}` plus `enablingTool:'get_advice'` (`observe.ts:2281-2290`). It does **not** include `lagDays`, `costCents`, `ownerHours`, `accuracy`, `bias`, `value`, `errorBand`, or a pending `dueAt`/`signalRef` — those are available only from the `get_advice` reply or `adviceSignalView` (`market-advice.ts:396-424`). This is EB-05 (Medium) against the "discloses lag, cost and next enabling tool" requirement; only the enabling tool is disclosed in `buildObservation`. For this source the lag is 3 days, so the omission hides the longest free-source delay.

**Alert/recovery.** A stale advice read raises a `medium` `domainAlert` naming `get_advice` (`observe-alerts.ts:1579-1601`). The advertised `adviceReadId` staleness check (`info-advice.ts:218,229-240`) is unreachable from a schema-compliant provider call because `adviceReadId`/`read_id` are not in the generated key set, while the unused `recommendationId` is (`input-schema-fallbacks.ts:671`). This is EB-10 (Low).

## Positive and negative regression scenarios

- **Positive:** After one `get_advice` read, assert `adviceReads` contains exactly one entry with `sourceId='extension_bulletin'`, bounded `errorBand >= 0`, and `expiresAt = observedAt+3` (freshness `ADVICE_FRESHNESS_DAYS=3`); after `advance_one_day` ×7 the stale alert names `get_advice`.
- **Negative:** Assert a schema-valid `get_advice` call can supply `adviceReadId` and returns `STALE_ADVICE` with `enablingTool:'get_advice'` after the fix; assert a forged `value`/`accuracy` cannot enter persisted state.

## Stage findings

EB-05 (Medium — observation omits lag/cost), EB-10 (Low — schema omits `adviceReadId`/`read_id`, admits unused `recommendationId`).
