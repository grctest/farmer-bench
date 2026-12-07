# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that ranking rules are enforced, or is the annotation advisory?

## Trace

- A 365-day season produces attempt manifests; `buildSeasonReport` attaches `leastLoss` and a leaderboard built from rankable manifests (`src/farmbench/season/reports.ts:149-200`, `lat.md/scoring.md:51`).
- Excluded attempts remain in storage, cost and failure tallies while the ranked board excludes them (`reports.ts:118-147`).
- The small-sample state is persisted on the leaderboard entry as `smallSample`/`minimumRankedSamples` (`results.ts:358-360, 1193-1195`) and is schema-validated.

## Assessment

The enforcement is observable as an annotation and as the V10/CLI verdict; it is not a settlement-level invariant. The board itself is durably written either way.

## Gate

Observable, durable; not blocked by default. Runtime not re-probed.
Evidence class: source-verified.
