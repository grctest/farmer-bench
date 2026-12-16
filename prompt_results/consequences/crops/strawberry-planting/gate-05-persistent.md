# Gate 5 — Persistent (strawberry)

Verdict: **Partial (source-derived; not re-probed).**

Survives across day 365/730: care stamps, `cropLoadPct`, bounded `yieldHistory` (`MAX_BLOCK_YIELD_HISTORY = 4`, `src/farmbench/engine/perennial-blocks.ts:261,906-932`), block age, structure condition/resale, provisional tags on unsold lots, skipped-year markers (`recordBlockSkippedYear:854`, `backfillSkippedYears:932`), winter injury and disease pressure.

Does not survive as required:
- No stand-loss state exists: the prompt requires a verdict on stand loss/second season, but a declining stand is only represented through factor terms. `ROTATION_PATHOGEN_HOST_GROUPS` groups `strawberry` under `orchard_replant`, yet only replant succession writes pressure.

Evidence: source-verified.
