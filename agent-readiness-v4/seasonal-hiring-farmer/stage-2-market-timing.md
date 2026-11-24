# Stage 2 — Market timing (seasonal hiring, v4)

Pool depth and surge are real, but the phase that selects them is still a caller-supplied string.

**Works (PARTIAL SH-1).** `hire_worker` reads `seasonPhase` from args, defaulting to `'normal'` (`src/farmbench/tools/registry/labor.ts:106-107`), and passes it to `hireMarketPoolSize`/`hireMarketCandidate`/`hireSurgeMultiplier` (`:120-141,253-264`). `get_hire_market` does the same (`:507-526`) and now returns `seasonPhase` and `isPeak` (`:532-533`), so an agent can see the phase it supplied. The primitives are seeded in `src/farmbench/engine/labour-management.ts:519-604,628-721`.

**Still broken.** No code derives the phase from `state.clock.day`. A harvest-week hire without the magic `'harvest'` argument silently prices off-peak, so "hire ahead of peaks" remains opt-in. **Fix.** Default `seasonPhase` from a shared `marketPhaseForDay(clock.day)` in both handlers, keep the explicit arg as override, and add the phase to observation.
