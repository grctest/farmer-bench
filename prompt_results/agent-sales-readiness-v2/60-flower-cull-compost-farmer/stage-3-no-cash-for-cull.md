# Stage 3: No cash for cull

Status: **FAIL: a cull channel pays positive cash.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/catalog/data/markets/markets.json` `flower_cull`: premium -60, accepted_grades [cull]; `channelAcceptsGrade` (`src/farmbench/engine/direct-channels.ts:63-74`) and `isCullChannel` (`:76-81`) allow it at `src/farmbench/tools/registry/market-channels.ts:542`.
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:205-265`) with `cull` haircut 0.65 returns 35% of quote, not zero. Verdict: **mint defect** (F-01).
