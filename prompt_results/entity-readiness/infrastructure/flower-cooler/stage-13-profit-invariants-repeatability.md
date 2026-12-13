# Stage 13 — Profit, invariants and repeatability

**Result: Not verifiable (economics).** Technical invariants hold for valid states, but the NAV mint (FC-C1) and ghost asset (FC-C2) make any margin meaningless until fixed; no fixed-seed run was executed.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Construction | 400,000c cash; structure 500,000c + asset 400,000c NAV (FC-C1) | `infrastructure-assets.ts:596-645`; `scoring.ts:818-830`; `scoring-nav-helpers.ts:35-48` | source-verified |
| Operating cost | energy `900 × 1.65 = 1,485c/day` + handling `200 × 1.125 = 225c/day` = 1,710c/day at the published setpoints, i.e. 624,150c per 365 days | `infrastructure-assets.ts:648-678` | source-verified |
| Repair | 15,000c per repair | `infrastructure-assets.ts:758-766`; `tools/registry/infrastructure.ts:200` | source-verified |
| Grade preservation | decay 1×/day at 3.5 °C/92.5% versus `(1 + 3 + 0.75) = 4.75×/day` in the no-cooler mode (24 °C/55%) | `flower-quality.ts:153-209` | source-verified |
| Revenue | flower bunch sale at the persisted grade through florist channels | `market-channels.ts:735-800`; `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Invariant hub | validates assets, structures and drainage on each Night; does not relate the asset to its structure (FC-C2) | `state/invariants.ts:207`; `infrastructure-assets.ts:3073-3214` | source-verified |
| Persistence | structure, asset, setpoints, condition, stored-lot decay stamps persist across day 365 | `storage-state.ts:11-37`; `infrastructure-assets.ts:181-212`; `crop-quality.ts:1241-1256` | source-verified |

## Economics

The preservation benefit is large (about 4.75× slower vase-life loss in the cooler versus no cooler), and the cooler is a hard prerequisite for harvesting flower crops at all. Against it: 400,000c capital, roughly 624,000c/year of energy/handling at the fixed setpoints, and repairs. Whether a flower enterprise repays that is a throughput question (flower revenue at the sold bunch count) that this audit did not run, and the current NAV mint would flatter any measured result. Report: **economic viability not verifiable**; do not infer it from a reference year or one seed.

## Invariants and repeatability

The invariant hub passes a freshly built cooler and a loaded cooler, and it also passes the orphan asset after a structure sale because nothing relates the two. The second season persists the structure, asset, setpoints, condition and per-lot decay ordinals; the annual due day is 150, with the H-01 arithmetic defect and the H-02 storm-stamp defect applying across years. Rebuilding in a later year is broken by the retained asset (FC-C2). No second-year run was executed.
