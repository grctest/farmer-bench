# Perennials

**Classification: GUARDED for continuity; PARTIAL for 2–3 year playability.**

Intent: `lat.md/crops.md#Crops and soil#Orchard and perennial husbandry`, `lat.md/crop-operations.md#Crop operations#Valuation and moisture` (stand value), `lat.md/tool-catalog.md#Tool catalog#Crop and animal expansion`, `lat.md/runner-scripts.md#...#Difficulty, conduct, and stewardship`.

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| Block record on field | Persists across years in `field.perennialBlock` | `src/farmbench/engine/perennial-blocks.ts#establishBlock` (structure at `:110-125`); field state is not cleared at the year loop |
| Bearing age | Advances with `yearIndex` | `perennial-blocks.ts:386` `age = clock.yearIndex - block.establishedYearIndex + 1`; `:561` same in `perennialBlockFactor` |
| `perennialBlockFactor` | Moves juvenile → mature by year, clamped `[0.6,1.2]` | `perennial-blocks.ts:552#perennialBlockFactor`, `:562-583`. Probe (apple): y0 `0.6`, y2 `0.607`, y3 `0.742`, y4 `0.883`, y5 `1.029` |
| Annual yield history | Keyed by year, bounded to 4 | `perennial-blocks.ts:99#MAX_BLOCK_YIELD_HISTORY`, `:342#recordBlockYield` (`:355` same-year guard, `:367` slice). Probe: 7 annual records → only years 3–6 retained |
| Bearing gate | Enforced per profile | `perennial-blocks.ts:374#harvestBlock`, `:387` rejects `age < bearingAgeYears`. Profiles at `:25-73`: apple 4, grape 3, peach 3, cherry 5 |
| Care windows | Year-indexed, wrap-around aware | `perennial-blocks.ts:586#daysPastWindow`, `:596#perennialBlockAlerts` (`:623` `lastPruneYearIndex !== yearIndex`); `inWindow` wrap-around verified in v2 S-08 |
| NAV of established block | Persists as a structure | `establishBlock` appends a `blockAsset` structure; `src/farmbench/engine/scoring.ts#collectRawSums` includes it (v2 B-01). 2-year scripted probe: `structures` 3,250,000 → 6,500,000c |

## Reality check / caveats

- Continuity itself is sound: age, factor, yield history, care stamps, and NAV all advance or persist with the year index.
- Playability within the prompt's 2–3 year horizon is mixed: grape/peach (3 years) reach bearing in year 3; apple (4) and cherry (5) do not within 3 years. The v2 perennial audit's S-01 ("bearing age exceeds the 365-day horizon") is correct for a one-year run but overstated for a 3-year run. Per the prompt's guardrail, no bearing-age or horizon constant was changed.
- The current factor clamp is `Math.min(1.2, …)` (`perennial-blocks.ts:583`), not `Math.min(1, …)` as recorded in v2 S-04 — that v2 finding is stale.
- Known non-continuity gaps from v2 remain relevant when exercising this area with a multi-year run: the harvested fruit lot has no working sale path (`agent-readiness-v2/perennial-orchard-vineyard-farmer/findings-and-fixes.md` N-01), `record_block_yield`'s `yieldScore` is missing from fallback schemas (N-03), and a block field can still be planted to an annual crop (S-05).

## Runtime evidence

`perennialBlockFactor` and `recordBlockYield` probes above; profile bearing ages and history cap confirmed. No live 3-year orchard dispatcher run was performed (the scripted driver only rotates annual crops), so the year-3 bearing outcome is code-traced from `harvestBlock:386-387`, not a claimed probe result.

## Cross-relevance

`agent-readiness-v2/perennial-orchard-vineyard-farmer/findings-and-fixes.md` B-01/B-02/B-03 (fixed NAV, lot mint, yield tool), S-01/S-04, N-01/N-02/N-03. `lat.md/agent-readiness.md` V2 re-analysis section.
