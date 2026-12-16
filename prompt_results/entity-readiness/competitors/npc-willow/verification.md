# Verification - npc-willow

## Checked

- Source-first document read.
- Current source: `competitors.json` willow row, `competitor-arena.ts` helpers and `DAILY_RETURN_BPS`, `scoring.ts#npcCapacityNavAdjustmentCents`, `logistics.ts#competitorQueueBuForDay`, `runner/competitors.ts` (`shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`).

## Not checked

- No test/provider/dispatcher probe. Whether the smallest NPC's occupancy survives rounding is unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
