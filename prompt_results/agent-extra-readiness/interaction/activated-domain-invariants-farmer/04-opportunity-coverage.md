# Stage 4 — Opportunity coverage

**Status: PARTIAL.** Opportunities are recomputed per call, but three gates advertise
inactive enterprises. *Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (771-795)
recomputes and validates advertised tools each call; live prompt caller exists
(`providers/prompt.ts`). *source-verified.*
Loose gates in `opportunityAvailable` (403+): `digester` is available when
`livestock.length>0 || fields.length>0` (481-482) with no digester seam;
`bootstrap_machine` when `cashCents>0` (492) even with machinery active; `pond` for any
field + cash (510) with no pond. Probe: `get_profit_levers` returned 41 levers including
these. *source-verified + runtime-probed.*

**Fix:** gate on proving state — digester → `extendedSystems.diversified?.digesters.length>0`;
pond → `extendedSystems.aquaculture?.ponds.length>0`; bootstrap_machine →
`machinery.machines.length===0`. The previously reported cap mismatch is **now fixed**:
`lat.md/tools.md:31` says "up to eight, capped by MAX_OBSERVED_OPPORTUNITIES" and the
constant is 8 (`observe.ts:68`).
