# Stage 4 — Slice selection

**Claim under test:** is the visible list a fixed leading slice that never rotates, or does it change with active domains?

**Source-verified.** `src/farmbench/engine/observe.ts#selectObservedOpportunities` (lines 608–625) takes a leading slice: persona-critical ids (`PERSONA_CRITICAL_OPPORTUNITY_IDS`, reserved slots = 1 at line 77) first, then `rest.slice(0, MAX_OBSERVED_OPPORTUNITIES - reserved)` with `MAX_OBSERVED_OPPORTUNITIES = 8` (line 58). The slice is recomputed each round from the freshly sorted list, so it *does* rotate as relevance changes — but it is still a leading cut, so a newly active domain whose lever scores below the top 7 (minus the reserved slot) never surfaces.

**Runtime-probed.** Opening order from `selectObservedOpportunities` put `sell_cull` first (the reserved persona-critical lever) even though raw `visibleProfitOpportunities` ranked it 7th, followed by `poultry`, `crop`, `livestock_processing`, `herd`, `health`, `bootstrap_herd`, `soil_test`. Pivot with a pond: the 8th slot became `pond` instead of `soil_test`. The leading cut therefore rotated.

**Verdict:** PARTIAL — rotation works for strong newly active domains; low-relevance ones remain crowd-out-prone. Finding F2.
