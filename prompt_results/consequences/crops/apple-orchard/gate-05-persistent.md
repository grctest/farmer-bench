# Gate 5 — Persistent (apple)

Verdict: **Pass with a stand-loss caveat (source-derived; not re-probed).**

Survives across day 365/730:
- care stamps (`lastPruneYearIndex`, `lastThinYearIndex`), `cropLoadPct`;
- bounded `yieldHistory` (`MAX_BLOCK_YIELD_HISTORY = 4`, `src/farmbench/engine/perennial-blocks.ts:261;906-932`);
- block age, structure condition/resale, unharvested status;
- skipped years: `recordBlockSkippedYear` (854) plus `backfillSkippedYears` (932) mean a bearing year with no harvest is history, not a phantom average;
- winter injury and disease pressure.

Caveat: no explicit stand-loss/death state exists for a block; a dead stand is only represented indirectly by factor floors and structure salvage. This is the remaining persistence gap (reported in findings).
