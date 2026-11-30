# Gate 5 — Persistent (barley)

Failed stands, rotation pressure, straw/stubble state, hot-bin state and receivables survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand persistence | Stand persists across ticks | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Rotation memory | Years-since-crop from history | src/farmbench/engine/crop-quality.ts#yearsSinceCrop (source-verified) |
| Carry-over | Rollover resumes obligations | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Stubble/straw state | Stubble/straw flags in catalog + residue path | src/farmbench/catalog/data/crops/barley.json (committed-artifact) |
| Hot-bin persistence | Wet-holding clocks persist | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Grade-loss persistence | Downgraded grade persists on lot | src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays (source-verified) |
| Receivable persistence | Tickets persist | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Ledger persistence | Entries survive rollover | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Tick continuity | runTick threads state | src/farmbench/engine/tick.ts#runTick (source-verified) |
| Gap: mulch-bonus marker | `MULCH_BONUS_CROPS` effect lacks explicit carry alert | MISSING — mulch-bonus carry alert (source-verified absence) |

Verdict: **Partial pass** — persistence live; mulch-bonus carry alert is a gap.
Evidence class: **source-verified**.
