# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | None required; carry lots across ticks, phases and the year boundary. |
| Registration/availability predicate | n/a |
| Handler | `engine/clock.ts#advancePhase` (pure rollover); persistence restore path validates lot/structure/asset/batch records. |
| Engine mutation | No reset writer: wet clocks only clear in `drying.ts#clearWetClockIfDry` (after real drying/aeration to safe moisture); prep stamps persist but are year-scoped for pricing; `failed` flags clear only through `repairInfrastructureAsset`/`clearLinkedStorageFailure`; grade changes only through aging/drying/settlement. |
| Scheduler/Night caller | Every Night pass reads the persisted stamps; `clock.ts#advancePhase` L122-130 increments `yearIndex` at day 365 without touching any other state. |
| Persisted state | `wetHoldingHours`/`wetHoldingLimitHours`, `storageQuality`, `aerationEquilibriumTargetPct`, `coStoredMateRiskIndexes`, `pestContaminated`, `heatDamageApplied`, `dryingBatches`, structure `lastBinPrep*`/`binBaited`/`pestPopulation`, asset `failed`/`lastInspected*`/`lastDustSweep*`, dryer tank. |
| Observation/alert | Year-stamped notices are not re-emitted for the same asset-year (dedup stamps `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`); the persisted condition remains visible in status reads. |
| Recovery action | Dry, aerate, bait, inspect, repair. |
| Buyer/disposal gate | The same persisted grade/moisture is read after rollover. |
| Ledger/NAV settlement | Receivables, payables and inventory balances persist; `computeNav` reads the same state. |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear`. |
| Evidence class | source-verified |

**Verdict: PASS.** No year-boundary reset of wet clocks, moisture/grade, spoilage, failed flags, receivables or aeration metadata was found. The one deliberate year-scope is bin prep: `binPrepStampMatchesYear` requires the same `yearIndex`, so a prep stamp stops pricing at rollover even within 180 days (F-06-08, Low). `dryingBatches` is canonical-omitted when absent and validated by `assertDryingBatchState` on restore.
