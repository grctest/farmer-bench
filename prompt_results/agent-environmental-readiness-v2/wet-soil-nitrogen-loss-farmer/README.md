# Wet-soil nitrogen loss farmer — agentic readiness audit

Lens: *saturated warm soils mineralize, denitrify and leach nitrate, so rainfall-driven nitrogen loss rewrites the fertility budget*, played through the public tool surface over one 365-day season.

Grounding docs: [[crops#Soil]], [[nutrient-herd-detail#Timing and retention]], [[land-water#Drainage]], [[weather#Daily weather]], [[tool-domains]], [[tool-catalog]].

## Verdict

Original verdict -> enhanced verdict: **Partially ready -> Partially ready** (unchanged). Enhancement pass: 3 confirmed / 2 corrected / 0 invalidated / 3 new. F-2's scope was incomplete (the balance read also uses the wrong denitrification band) and F-5's cap arithmetic was wrong; new findings cover the zoned fertilize path, urea incorporation rain, and the missing mineralization read.

**Partially ready.** The N engine is live and conserved: mineralization and denitrification respond to temperature and WFPS, leaching is tied to real drainage, tile drainage feeds the soil-water pool, and the mass-balance assertion runs inside `updateSoilWithFlux`. What is incomplete is the *agent-facing* side: wet-spring retention is computed from a caller number rather than the season's rain, and the nitrogen-balance read recomputes a different flux than the simulation settles and never shows the persisted process ledger.

## Findings by severity

| Severity | Count |
|---|---|
| High | 2 |
| Medium | 2 |
| Low | 1 |

After the enhancement pass: High 2, Medium 4, Low 2 (NEW-01 and NEW-02 are Medium, NEW-03 is Low).

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [01-orientation.md](01-orientation.md) — mineral N and saturation state.
2. [02-mineralization.md](02-mineralization.md) — warm, wet days release N.
3. [03-denitrification-leaching.md](03-denitrification-leaching.md) — saturated conditions remove nitrate.
4. [04-drainage-interaction.md](04-drainage-interaction.md) — tile drainage changes waterlogging and loss timing.
5. [05-mass-balance.md](05-mass-balance.md) — applied − uptake − losses vs the measured pool.
6. [06-yield-profit.md](06-yield-profit.md) — does the year reward keeping N out of loss pathways.

Verification: [verification.md](verification.md).
