# Gate 5 — Persistent (cherry)

Verdict: **Pass with a stand-loss caveat (source-derived; not re-probed).**

Survives across day 365/730: care stamps, `cropLoadPct`, bounded `yieldHistory` (`MAX_BLOCK_YIELD_HISTORY = 4`, `src/farmbench/engine/perennial-blocks.ts:261,906-932`), block age, structure condition/resale, unharvested status, skipped-year markers (`recordBlockSkippedYear:854`, `backfillSkippedYears:932`), winter injury and disease pressure.

Caveat: no explicit stand-loss/death state exists; failure is represented only by factor floors and salvage. Evidence: source-verified.
