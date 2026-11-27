# Stage 7: Outcome

**Auditor question.** Check scoreFarmRun and RANKABLE_OUTCOMES; is the season actually ranked on realized value?

## Design claim

The terminal outcome must be reachable and rankable on realized value.

## Source-verified evidence

`engine/scoring.ts#scoreFarmRun:968+` selects holding for `completed` and forced for any other outcome, with bankruptcy authoritative. `runner/rankability.ts#RANKABLE_OUTCOMES:9` is `Set(['completed','bankrupt'])`; `isRankable:65-67` negates `shouldExcludeFromRanking:50-62`, which excludes explicit flags, failure classes, bad verification telemetry and outcomes outside the set. `MIN_RANKED_ATTEMPTS=5` (`:6`).

## Runtime / artifact evidence

Seed-1 probe returned `outcome:'completed'`, `profitCents:-20105289`, `profitable:false` — a rankable outcome on realized value, matching the committed baseline.

## Verdict

**WORKS — outcome is reachable and ranked on realized value.**

## Fix

None.

