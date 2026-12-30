# Gate — Executed

Evidence class: **source-verified**. No runtime probe.

## Result

**Pass with one timing defect.**

| Check | Result | Evidence |
|---|---|---|
| Dispatcher validation/normalisation | pass | `validateToolArgs` / `normalizeToolArgKeys` run before the handler; closed schema; aliases mirrored |
| Idempotency | pass | `adviceRequestKeys` dedupe per source/topic/day for every topic (resolved `NC-05`); duplicate returns `DUPLICATE_ADVICE_REQUEST` before any charge |
| Real handler | pass | `infoAdviceToolEntries` handler computes truth, noise, observation, read, ledger, hours, pending request |
| Synchronous mutation | pass | returns mutated state (`extendedSystems.infoNetwork`, `wellbeing.workedHoursToday`, advice read); no asynchronous side channel |
| Night scheduler | pass structurally, off by one | `finance-system.ts:183` calls `advanceAdviceNight`; receives pre-advance `completedClock`, so lag-1 lands a day late (`NC-08`) |
| Delivered signal persistence | pass | `deliveredSignals` bounded map + `lastPriceSignal` |
| No caller economics | pass | cash gate uses catalog cost; owner-hours from catalog |

See [03-advice-generation-and-error-band.md](03-advice-generation-and-error-band.md)
and [04-lag-and-decision-value.md](04-lag-and-decision-value.md).

