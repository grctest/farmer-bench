# Gate 5 - Persistent

**Verdict: PARTIAL**

**Evidence class:** source-verified (state shapes and readers); committed-artifact (persistence snapshot verification in `lat.md/persistence.md`).

Every carrier below is stored in `FarmState` with its own stamp and survives tick, phase and crop-year rollover. The one partial row is the herd replacement binding: the episode row persists, but its `herdId` no longer names a live target.

| Path | Persisted carrier and stamp | Rollover behaviour | Verdict |
|---|---|---|---|
| Animal -> herd/cohort | `HerdState.disease` (`daysRemaining`, absolute `quarantineUntilDay`, `withinHerdPrevalencePct`), `clinicalSick`, `tickMortalityDebt`; `HealthEpisodeState.startedYearIndex/Day`, `endedYearIndex/Day` | Stamps are absolute ordinals (`yearIndex * 365 + day`) or day counters advanced nightly, so day 365 -> year 1 day 1 does not reset them | PARTIAL: episode `herdId` is not re-keyed on replacement (F-03-01) |
| Herd -> buyer/processor | herd `head`/`valueCents`; movement rows with `yearIndex/Day`; processor slot ledger | Movement cap preserves the earliest purchase row; absolute-day slot keys | Complete |
| Wet grain -> bin/dryer/buyer | `wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct`, `grade`, `storageQuality.storageLossPct`, `coStoredMateRiskIndexes`, `aerationEquilibriumTargetPct` | No year-boundary reset: the clock is cleared only by drying/acration to safe moisture; grade and loss follow lot splits through `transferGrainLot` | Complete |
| Broken machine -> missed window | machine `condition`, `engineHours`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`; order `status`, `pausedReason`, `priority`, `resumeAfterTick` | `pausedDays` crosses years through `currentYearIndex`; repair record rewritten each job | Complete |
| Water -> soil -> crop | `FieldState.burstUntilDay` (absolute), `burstCostPosted`, `winterisedYearIndex/Day`; `WaterState.usedMl`; soil `waterMm` | Burst window is absolute; winterisation stamps are crop-year scoped so a new year must re-winterise; allocation usage carries | Complete |
| Air/drift -> neighbour | `NeighbourState.standing`, `complaints`, `complaintRecords[]`; reputation records with last update year/day | Standing clamped and retained; no annual reset | Complete |
| Shared people -> capacity | `WorkerState.injury`, `illness`, `fatigue`, `payAccruedCents`; comp claims | Durations are day counters; recovery runs in the Night pass | Complete |
| Storage/finance -> NAV | ledger postings (content-addressed), `finance.*` counters, `programsState.applications` markers | Postings are append-only and once-keyed by crop year; markers are year-scoped | Complete |

Snapshot readback re-validates the chain: `persistence/snapshot-storage.ts#parseSnapshotRow` recomputes the stored hash and runs `state/invariants.ts#assertStateInvariants` before a snapshot is trusted (`lat.md/persistence.md`, committed-artifact). No silent field reset at day 365 was found in the sampled carriers; the only failure is the stale entity binding in F-03-01.
