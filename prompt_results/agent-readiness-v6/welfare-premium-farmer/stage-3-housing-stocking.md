# Stage 3 — Housing and stocking (welfare-premium farmer)

**Stage verdict: Fully functional (technical).** Housing guide, capacity, pasture stocking density, 21-day rest, residual limits and overstocking penalties are live through tools and the herd tick. A stale header comment misstates caller coverage. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_herd_guide` | read | `housingToolEntries` `src/farmbench/tools/registry/housing.ts` | `HOUSING_GUIDE_MATRIX` | — | — | source-verified |
| `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock` | action schemas | `housingToolEntries` | capacity and pasture seams | Night | fence/water gates | source-verified |
| `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift` | engine helpers | `housing-grazing.ts` | consumers at `livestock-tick.ts:958-970` and `livestock-reserves.ts:361` | Night condition/mortality | — | source-verified |

## Complete trace

`AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa` and `grazingDaysAvailable` are consumed by live tick/reserve paths, so the housing/stocking inputs to `herdWelfare` are real. WP-05: despite this, the file header at `housing-grazing.ts:2-7` still claims these helpers have "no tick/tool callers" and that "no parcel carries pasture acres" — a documentation defect that could mislead a future auditor into treating a live seam as dead.

## Findings raised in this stage

- **WP-05 (Low):** stale header comment contradicting live callers.
