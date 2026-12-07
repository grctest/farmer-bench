# Stage 3 - Feed and nutrition: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Feed cost | `FISH_FEED_CENTS_PER_FINGERLING = 100` charged at stock/feed (`src/farmbench/engine/animal-enterprises.ts`) | source-verified |
| Growth | `FISH_GROWTH_DAYS = 120`, `FISH_LB_PER_FINGERLING = 1.5` | source-verified |
| Feed -> weight | feed state feeds harvest weight in the aquaculture Night/update path | source-verified (constant wiring) |
| Water fouling | overfeeding degrades water quality, which feeds mortality/health | source-verified (fields) |

## Findings

None new. The feed action is not cash-only: the 1.5 lb harvest weight is derived from the stocked/feed state.
