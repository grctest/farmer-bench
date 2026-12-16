# Stage 4 - Effective

**Gate:** intended variable changes; dependent reads consume persisted truth.

| Check | Evidence | Class |
|---|---|---|
| Stale bedding penalises health | `beddingStalenessPenaltyPerDay` with published `BEDDING_DRY_DAYS` (`src/farmbench/engine/care.ts:459-470`, `:331-340`) | source-verified |
| Duty status affects pay | half pay for late, no pay for no-show on duty days (`workforce.ts:773`) | source-verified |
| Night work exposure tracked | `nightWorkExposure`/`nightWorkRecoveryDays` on `WorkerState` (`src/farmbench/engine/labor.ts:122-130`) | source-verified |
| Fatigue/recovery shared | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS` (`labor.ts:163-168`, `:363-366`) | source-verified |

Trace: tool duty round · mutation herd care ledger, worker fatigue · Night recovery · persisted care records · observation welfare status · ledger wages · symbols `beddingStalenessPenaltyPerDay`, `nightWorkExposure` · source-verified.

Assessment: Pass with caveat: LW-01 (Night standing-duty rounds bypass care-task cost/domain settlement) was not re-confirmed in this pass and stays historical.
