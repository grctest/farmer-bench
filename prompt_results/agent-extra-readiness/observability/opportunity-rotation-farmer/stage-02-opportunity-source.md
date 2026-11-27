# Stage 2 — Opportunity source

**Claim under test:** trace `visibleProfitOpportunities` to see how candidates are built and ordered.

**Source-verified.** `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (lines 771–796) maps `PROFIT_OPPORTUNITIES` with `opportunityRelevance(item, state)`, filters via `opportunityAvailable`, sorts by `relevance` descending with the catalog index as tie-break (lines 780–783), then validates each advertised tool with `validateRegisteredToolReference` (lines 793–795) — a phantom tool makes a lever undiscoverable instead of sending the agent to `UNKNOWN_TOOL`.

**Live caller chain (verified):**
`src/farmbench/engine/profit-opportunities.ts#visibleValidatedProfitOpportunities` (line 803, delegates at 806) ← `src/farmbench/engine/observe-views.ts#buildObservationTail` line 3092 (`const visibleOpportunities = visibleValidatedProfitOpportunities(state)`) ← `src/farmbench/engine/observe.ts#buildObservation` line 2347 destructures it and line 2424 calls `selectObservedOpportunities(visibleOpportunities)`. A second live caller is `src/farmbench/providers/prompt.ts` line 285 (cheat-sheet levers). So the helper is **not** dead code.

`lat.md/tools.md#Observations` says the list comes from "the same catalog the `get_profit_levers` tool publishes" — consistent with the shared `PROFIT_OPPORTUNITIES` authority.

**Runtime-probed.** On the `--seed 1` opening, raw `visibleProfitOpportunities` began `['poultry','crop','livestock_processing',...]`; after adding a pond it began `['poultry','crop','livestock_processing','herd','health','bootstrap_herd','pond',...]`.

**Verdict:** PASS — source and probe agree the source is live and relevance-ordered.
