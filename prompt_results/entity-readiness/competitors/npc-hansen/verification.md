# Verification - npc-hansen

## Checked

- Source-first document read.
- Current source: `competitors.json` row, `competitor-arena.ts` (`competitorOpeningEconomics`, `competitorJitter`, `publicCompetitorRows`, `advanceCompetitorArenaState`, `elevatorSlots`, `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`), `scoring.ts#npcCapacityNavAdjustmentCents`, `logistics.ts#competitorQueueBuForDay`, `runner/competitors.ts` (`shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`).

## Not checked

- No test/provider/dispatcher probe. Elevator contention magnitude, NAV adjustment magnitude and relative-NAV placement are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
