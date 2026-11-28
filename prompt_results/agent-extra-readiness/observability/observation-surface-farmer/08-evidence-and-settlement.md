# Stage 8 — Evidence and settlement

**Status: WORKS.** A fixed-seed season produces observable, fresh state.
*Evidence: runtime-probed + source-verified.*

Seed-1 probe: `get_observation` ok with `cashCents`, `cashFlow`, `domains`,
`capabilities:7`, `fields` (with trafficability stamps), `noticeCount:0`;
`get_profit_levers` returned 41 levers while the observation slice capped at 8.
`buildObservation` populates all named slices from current state on each call.
*runtime-probed.*

The previously reported opportunity-cap mismatch is **now fixed** in the committed doc
(`lat.md/tools.md:31` says "up to eight"), and the previously missing `farmPlan`,
`capabilities` and `lineage` are now implemented. Remaining gaps are enabling-tool
annotations and domain slices, not freshness or completeness of core state.
