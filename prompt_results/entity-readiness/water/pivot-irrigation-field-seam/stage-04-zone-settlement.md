# Stage 4: Zone settlement

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Step | Symbol | Behaviour | file:line | Evidence |
|---|---|---|---|---|
| VRI record | `setVariableIrrigation` | bounded 0.5-1.5 factors, <= 6 zones, duplicate/unknown zone rejected; clears stale settlement | `src/farmbench/engine/variable-irrigation.ts:136-165`; tool `src/farmbench/tools/registry/crop-animal-expansion.ts:252-291` | source-verified |
| Per-zone split | `settleVariableIrrigation` | one entry per zone, neutral 1 without a factor, effective = applied x factor | `variable-irrigation.ts:100-124` | source-verified |
| Cap | `MAX_VRI_ZONES = 6` and factor band | `variable-irrigation.ts:12`, `:147-159` | source-verified |
| Apply | `applyIrrigateCompletion` | weighted effective mm across zones; energy from `appliedMm x order.acres`; right `usedMl += volumeMl` once | `src/farmbench/engine/water-rights.ts:1835-1917` | source-verified |
| Energy authority | `irrigationEnergyCostCents` with `well` and the right's persisted tariff | `water-rights.ts:1858-1877`, `:812-828` | source-verified |
| Caller inputs | VRI factor outside 0.5-1.5 refused; moisture reading advisory only | `water-rights.ts:1482-1615` | source-verified |

The pass is charged once: one `IrrigationEventState`, one right increment and
one `utilities`/`cash` posting per completion (`water-rights.ts:1878-1901`,
`:2017-2033`). The zone factors can only redistribute effective water, never
the pumped volume.

**SEAM-02 (Low):** settlement recomputes the remaining annual volume and well
capacity (`water-rights.ts:1743-1759`) but does not re-check
`order.acres > right.acres`; that gate exists only at order time
(`water-rights.ts:722-733`). If the right is replaced between booking and
completion, the acreage limit is not re-enforced.

Stage verdict: **fully functional** with SEAM-02.
