# Verification - npc-prairie

## Checked

- Source-first document read.
- Current source: `competitors.json` prairie row, `competitor-arena.ts` helpers and `DAILY_RETURN_BPS`, `scoring.ts#npcCapacityNavAdjustmentCents`, `logistics.ts#competitorQueueBuForDay`, `runner/competitors.ts` shared-capacity/ranking.

## Not checked

- No test/provider/dispatcher probe. Contention magnitude and NAV effect are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
