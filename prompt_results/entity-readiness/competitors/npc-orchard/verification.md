# Verification - npc-orchard

## Checked

- Source-first document read.
- Current source: `competitors.json` orchard row, `competitor-arena.ts` opening/advance/slots/summary helpers, `scoring.ts#npcCapacityNavAdjustmentCents`, `logistics.ts#competitorQueueBuForDay`, `runner/competitors.ts` (`shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`).

## Not checked

- No test/provider/dispatcher probe. Contention magnitude and relative-NAV rows are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
