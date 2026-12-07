# Stage 05 — Management practices: best and worst (oats)

**Stage question:** Do planting, spraying, tillage and harvest interventions change persisted oats/soil state, stay recoverable when blocked, honour no-till, and earn the mulch credit?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Crop work-order tools (`plant_crop`, `spray_crop`, `till_field`, harvest) are registered. |
| Reachable | ✔ | source-verified | Shared inventory/cash/machine gates. |
| Executed | ✔ | source-verified | Work orders bind machines/operators or queue via scheduler. |
| Effective | ◐ | source-verified | Interventions mutate state; mulch credit is at harvest, not tillage. |
| Observable & recoverable | ✔ | source-verified | Blocked work returns specific codes; no-till refusal is in `tillage-policy.ts`. |
| Settled & durable | ✔ | source-verified | Field/crop state persists. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`plant_crop` / `spray_crop` / `till_field` → work-order planning (`tools/work-order-planning.ts`) → scheduler binding (`scheduler/work-orders.ts`) → `crop-operations.ts` / `tillage-policy.ts` mutation → field state (stand, pH, compaction, residue) → harvest reads residue for mulch bonus → observation.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| No-till refuses till | `src/farmbench/engine/tillage-policy.ts` | source-verified | Present (shared) |
| Plant 340 L/ha operations | `oats.json` `fs25_reference_seed_rate` 340 L/ha (provenance-only) | source-verified | Reference only |
| Mulch bonus at harvest | `src/farmbench/engine/timing-curves.ts:1141` + `mulchCarryStateForField:1186` | source-verified | Present |
| Spray efficacy / PHI / REI | `src/farmbench/engine/agronomy-spray-efficacy.ts`, `application-constraints.ts` | source-verified | Present (shared) |
| Blocked work recoverable | `src/farmbench/engine/scheduler/work-orders.ts` carry-over | source-verified | Present |

## Source-verified specifics

- `MULCH_BONUS_CROPS` includes oats, and the mulch carry state is computed from field residue; a no-till oats field can earn the establishment bonus through `establishmentBonusPct` (`yield.ts:499`).
- The 340 L/ha figure is the fs25 reference; the planted population uses 2.5 bu/ac, so calibration is not driven by the L/ha number.

## Gaps

- No oats-specific intervention test was found; all mechanics are shared small-grain mechanics. The prompt's "planter out of calibration when converting bu/ac to seeds/ac" is covered by `seed-populations.ts` arithmetic but not by a runtime calibration test.
- The nurse-crop companion changes `field.intercrop` state (`intercropping.ts:161` `plantIntercrop`), which is real persisted state rather than a catalog label; however the crop guide does not enumerate it (O-03).
