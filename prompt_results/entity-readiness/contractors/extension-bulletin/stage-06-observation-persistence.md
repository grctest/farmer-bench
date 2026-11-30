# Stage 6: Observation and persistence

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `buildObservation`. |
| Exported schema | `adviceReadId`, `signalRef`, `expiresAt`, `freshnessDays` returned. |
| Registration / availability | Registered once; read persisted on success. |
| Handler / dispatcher | `AdviceRead` built with `sourceId`, `topic`, `value`, `errorBand`, `observedAt`, `expiresAt` (:531-543); `recordAdviceRead` persists (:609). |
| Engine mutation | `adviceReads`, `adviceOwnerHoursToday`, `adviceRequestKeys` updated (:597-609). |
| Scheduler / Night caller | `adviceAlerts` published (:642); `adviceSignalView` in observe-views (:984). |
| Persisted state / invariants | `ADVICE_FRESHNESS_DAYS=3` gates expiry (`info-state.ts#activeAdviceReads:240`). |
| Observation / alert | Lag, cost, accuracy, band and enabling tools returned (:617-657). |
| Ledger / NAV settlement | No cash posting for free read. |
| Exact source symbols | `info-advice.ts:531-543,597-609,642`; `info-state.ts#activeAdviceReads:240`. |

## Stage-specific reality

`AdviceRead` is persisted with source id, day and bounded advice, and `buildObservation`/tool data disclose lag, cost (0¢ + 0.25h), freshness (3 days) and the next enabling tool (`get_advice`/`sell_spot`). Persistence across ticks is provided by `activeAdviceReads` expiry filtering.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| AdviceRead persisted with id/day/bounded value | `info-advice.ts:531-543,609` | source-verified | full |
| Observation discloses lag/cost/next tool | `info-advice.ts:617-657` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Persistence and observation are complete for the free read.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
