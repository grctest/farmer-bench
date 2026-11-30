# Gate 3 — Progressive and bounded (strawberry)

Age, unpruned, overload and biennial terms in `perennialBlockFactor` degrade quality under an explicit 0.6-1.2 clamp with integer lot settlement and no arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest after a neglected year reaches the factor through `harvest_perennial_block` | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Registration/availability predicate | Bearing gate `age < bearingAgeYears -> NOT_BEARING`; strawberry bears at 1 so year-1 harvest is legal | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (strawberry `bearingAgeYears: 1`) |
| Handler | `qualityFactor = perennialBlockFactor(field, clock, seed)` then quantity, grade, haircut | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Engine mutation | Base `0.25 + age / (bearingAgeYears * 1.5)`; unpruned `x0.85`; overload `x(1 - min(0.25, (load-75) x 0.005))`; biennial `x(1 - 0.05)` when last > mean over non-advisory history (n>=2) | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Scheduler/Night caller | Deterministic noise via `rngPhaseCoordinate` + `uniform` (0.97-1.00 band), seed-pinned | `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform` |
| Persisted state | `lastPruneYearIndex`, `cropLoadPct`, `yieldHistory` (advisory-excluded, sliced to last 4) drive the factor | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY` |
| Observation/alert | `perennialQualityFactorForField` makes care/load/biennial state observable on pure block fields | `src/farmbench/engine/perennial-blocks.ts#perennialQualityFactorForField` |
| Recovery action | Pruning before harvest removes the `x0.85` term next year; thinning to 75 removes overload; neither erases history | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Buyer/disposal gate | Grade bands `US No. 1 / US No. 2 / sample` at factor 0.85 / 0.70 with value factors 1 / 0.85 / 0.65 | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Ledger/NAV settlement | `quantityLb = max(1, round(acres x 14000 x factor x training))`; haircut `valueCents` with `max(1, ...)` floor; integer cents | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |

Example: 10 ac, unpruned, load 90 — factor ~0.917 x 0.85 x (1-0.075) x noise lands near
`sample` grade at 0.65 value factor, then the 50 percent provisional haircut. Bounded at
every step; no path resets stamps or history for free.

Verdict: **Fully functional**

Evidence class: source-verified
