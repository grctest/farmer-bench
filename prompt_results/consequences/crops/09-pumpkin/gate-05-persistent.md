# Gate 5 — Persistent (pumpkin)

Failed stands, field history, pathogen pressure, over-held lots and receivables survive their documented ticks, phases and years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand persistence | Stand record persists across ticks until completed | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Field history | Field history carried for rotation/pathogen | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure (source-verified) |
| Carry-over decision | Year-boundary resume logic preserves obligations | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Stored-lot persistence | Lots persist across ticks via storage state | src/farmbench/engine/state/storage-state.ts (source-verified) |
| Quality persistence | Stored-quality advance rewrites persisted lot | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Receivable persistence | Settlement tickets persist receivables | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Liability persistence | Ledger entries persist across rollover | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| NAV persistence | Scoring reads persisted cash/inventory/liabilities | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Tick continuity | runTick threads state forward, no silent wipe | src/farmbench/engine/tick.ts#runTick (source-verified) |
| Gap: horizon marker | No pumpkin-named unharvested-field marker found | MISSING — unharvested stand horizon marker (source-verified absence) |

Verdict: **Partial pass** — persistence machinery is live; an explicit unharvested-field marker is a gap.
Evidence class: **source-verified**.
