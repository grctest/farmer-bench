# Gate 02 — Immediate and stateful

First damage changes persisted state and the observation reads that same truth rather than a stale copy.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Damage write | engine mutation persists first damage | src/farmbench/engine/observe.ts#buildObservation |
| Delta proof | delta computed against prior truth | src/farmbench/engine/observe.ts#observationDelta |
| Briefing parity | briefing reads same observation | src/farmbench/engine/observe.ts#buildBriefing |
| Notice identity | notices keyed unique per event | src/farmbench/core/ids.ts#uniqueNoticeId |
| Frost agreement | field and weather gates agree | src/farmbench/engine/weather.ts#assertFrostHarvestGateParity |
| Compaction truth | carryover alert reads persisted depth | src/farmbench/engine/soil-grading.ts#deepCompactionCarryover |
| Grade truth | sale reads persisted grade | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents |
| Condition truth | capacity reads persisted condition | src/farmbench/engine/machinery.ts#machineGrounded |
| Ledger truth | postings read same mutation | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Hash proof | state hash covers damage | src/farmbench/engine/facade.ts#stateHash |

Verdict: Pass

Evidence class: source-verified
