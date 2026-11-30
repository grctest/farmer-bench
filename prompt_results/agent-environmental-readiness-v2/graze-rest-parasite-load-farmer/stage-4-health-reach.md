# Stage 4 — Health reach (broken)

The persisted paddock load never reaches herd intake, condition, health or valuation. This is the central suspected seam and it **reproduces on current source**; **source-verified** by exhaustive caller search.

## Trace

- Every current read of `parasiteLoad` in `src/` is in `engine/grazing.ts` (mutation), `engine/housing.ts:545` (linear decay), `engine/intercropping.ts:223,333,384` (grazing records) or `tools/registry/housing.ts` / `tools/registry/intercropping.ts` (readouts). **No read exists in `livestock-tick.ts`, `livestock-husbandry.ts` health paths, `livestock-health.ts`, `livestock-detail-tick.ts` or `scoring.ts`.**
- `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy` (`:865-906`) is live (`engine/herd-work.ts:342`, `tools/livestock/registry-livestock-parasites.ts:131`) but keys off `fecEpg`, `daysSinceFec`, product rotation and refugia — **not** paddock load.
- FEC burden is a seeded draw scaled by condition: `registry-livestock-parasites.ts:60-63` `burden = draw * 1500 * (1 - health/200)`. A high-load paddock cannot raise it.
- Drenching does mutate health (`registry-livestock-parasites.ts:154-157`, `herd-work.ts:368-375` with withdrawal) and the herd tick applies `heatIntakeFactor` (`livestock-tick.ts:236-239`) — but neither path reads paddock load.

## Verdict

**Broken / advisory seam.** Load is stored, validated, accumulated, decayed and displayed, yet never consumed by the herd tick. Grazing a parasite-heavy paddock has no health or intake consequence; resting it has no health benefit except forage. See G-F1.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Broken for pricing: no consumer of paddock load in the herd tick (High).
