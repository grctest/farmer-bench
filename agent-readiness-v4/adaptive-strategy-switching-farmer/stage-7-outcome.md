# Stage 7 — Outcome

**Current state: invariants and multi-domain NAV work; benchmark profitability is only PARTIAL (2/3 profitable), adaptive-specific profitability is unmeasured.**

Multiple domains coexist without system-set divergence: tick assembly is a pure function of run options (`src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/tick.ts#runTick`) and `assertDomainCapabilities` is composed into create/restore (`src/farmbench/engine/facade.ts`). Adding optional seams does not itself fail the invariant gate; the v3 plan-amendment crash is fixed. NAV buckets for automation/sensor/water-right capital are present (`src/farmbench/engine/scoring.ts`), and both bases share `navCore`.

Profitability: the regenerated `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707 / +1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold; `scripts/check-reference-year.ts:40-55` fails closed when a flag disagrees with recomputed profit in either direction. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable. v3 S7 is therefore only PARTIAL.

**Caveat / limits.** Seed 1 remains unprofitable and this is the whole-farm scripted driver (scripted custom-work income included), not an adaptive-pivot reference; a pivot-specific profit band is not published. `farmPlanVariance` now reflects an amended plan because the amendment is valid state. No runtime probe was re-run; source/artifact verified only.
