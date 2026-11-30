# Gate 5 — Persistent (potato)

Failed stands, rotation pressure, cure/cellar state, sample lots, plow obligation and receivables survive their boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand persistence | Stand persists across ticks | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Rotation memory | Years-since-crop from history | src/farmbench/engine/crop-quality.ts#yearsSinceCrop (source-verified) |
| Carry-over | Rollover resumes obligations | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Cure persistence | Cure outcome persists on lot | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (source-verified) |
| Cellar persistence | Holding/cellar state persists | src/farmbench/engine/state/storage-state.ts (source-verified) |
| Sample-lot persistence | Downgraded grade persists | src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays (source-verified) |
| Receivable persistence | Tickets persist | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Ledger persistence | Entries survive rollover | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Tick continuity | runTick threads state | src/farmbench/engine/tick.ts#runTick (source-verified) |
| Gap: plow obligation | No mandatory next-season plow obligation carried | MISSING — plow obligation carry (source-verified absence) |

Verdict: **Partial pass** — persistence live; plow-obligation carry is a gap.
Evidence class: **source-verified**.
