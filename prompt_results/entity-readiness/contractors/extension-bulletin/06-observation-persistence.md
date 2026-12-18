# Stage 6 - Observation and persistence

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe.

## Question

Is `AdviceRead` persisted with the source id, day and bounded advice, and does `buildObservation` disclose the lag, cost and next enabling tool?

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| A read carries a source-derived id, source id, topic, value, band, observed day and expiry | source-verified | `src/farmbench/engine/info-state.ts#AdviceRead` lines 174-190; `src/farmbench/tools/registry/info-advice.ts` lines 615-627 | Pass |
| The id never discloses the seed | source-verified | `src/farmbench/engine/info-state.ts#adviceReadId` lines 220-235 hashes a one-way seed token | Pass |
| Reads are retained in bounded state | source-verified | `#recordAdviceRead` lines 238-245; `MAX_ADVICE_READS = 16` line 206 | Pass, with cross-source eviction (EXT-11) |
| Reads are persisted with the run | source-verified | they live on `ExtendedSystemsState.infoNetwork` inside `FarmState`, which is canonicalised and snapshotted by `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | Pass |
| `buildObservation` publishes the source lag/cost and read age | source-verified | `src/farmbench/engine/observe.ts` info slice lines 4112-4220: `adviceSources` (lag, cost, hours), `adviceReads` (age, terms, confidence), `pendingAdvice` (dueAt), `enablingTool: 'get_advice'` | Pass once the seam exists |
| The observation discloses the info slice at opening | source-verified | `infoView` is `undefined` when `state.extendedSystems?.infoNetwork` is undefined; the canonical opening has no `infoNetwork` (`scenario.ts` writes none) | Gap: no disclosure until the first read creates the seam |
| Alerts name the enabling tool | source-verified | `adviceAlerts` sets `enablingTool: 'get_advice'`; `observe-alerts.ts` lines 3057-3088 publish stale and pre-expiry rows | Pass |
| Expiry is inclusive and shared | source-verified | `infoNotExpired` lines 337-345 | Pass |
| Retained reads are validated by the invariant hub | source-verified | `assertAdviceState` validates pending requests and counters but not `adviceReads`, `deliveredSignals` or `weatherSignalRequests` | Gap (integrity, not currently reachable without tampering) |

## Full trace

- **Public tool/action and exact schema**: `get_advice`; read-side `get_observation`.
- **Registration and availability predicate**: one entry, phase `*`.
- **Handler**: `infoAdviceToolEntries`; `recordAdviceRead`; `activeAdviceReads`; `adviceAlerts`.
- **Engine mutation**: `infoNetwork.adviceReads` append/replace with cap 16.
- **Scheduler/Night caller**: `advanceAdviceNight` writes delivered signals; the observation is rebuilt per round.
- **Persisted state and invariants**: `adviceReads`, `pendingAdviceRequests`, `weatherSignalRequests`, `deliveredSignals`, `lastPriceSignal`, `adviceRequestKeys`, `adviceOwnerHoursToday`, `adviceVisits`, `lastAdviceYearIndex`.
- **Observation/alert**: `observe.ts` info slice; `observe-alerts.ts` advice alerts; `adviceConfidenceLabel`.
- **Ledger/NAV settlement**: reads are not NAV assets; nothing posts for extension.
- **Exact source symbols**: `AdviceRead`, `recordAdviceRead`, `activeAdviceReads`, `adviceAlerts`, `ADVICE_FRESHNESS_WARNING_DAYS`, `MAX_ADVICE_READS`, `adviceReadId`, `buildObservation`, `publishedAdviceTerms`.

## Verdict

**Partially functional**: persistence and observation are real and bounded, and the enabling tool is named. The read identity omits the subject (EXT-01), the read cap is shared across sources (EXT-11), and the observation hides the info slice until the seam exists.
