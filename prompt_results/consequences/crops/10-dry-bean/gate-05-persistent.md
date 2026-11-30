# Gate 5 — Persistent (dry bean)

Failed stands, rotation pressure, hot-bin state, sample-grade lots and receivables survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand persistence | Stand record persists across ticks | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Rotation memory | Years-since-crop from field history | src/farmbench/engine/crop-quality.ts#yearsSinceCrop (source-verified) |
| Carry-over | Year-boundary resume preserves obligations | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Hot-bin persistence | Wet-holding clocks persist per lot | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Lot persistence | Lots persist via storage state | src/farmbench/engine/state/storage-state.ts (source-verified) |
| Sample-grade persistence | Grade persists on lot record | src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays (source-verified) |
| Receivable persistence | Settlement tickets persist | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Ledger persistence | Entries survive rollover | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Tick continuity | runTick threads state forward | src/farmbench/engine/tick.ts#runTick (source-verified) |
| Gap: residue marker | No bean-named unharvested-residue marker found | MISSING — unharvested-residue marker (source-verified absence) |

Verdict: **Partial pass** — persistence machinery live; explicit residue marker is a gap.
Evidence class: **source-verified**.
