# Stage 05 — Management practices: best and worst (barley)

**Stage question:** Do planting, N, fungicide and tillage interventions change persisted barley/soil state, remain recoverable when blocked, honour no-till, and reflect `straw_yielding` residue in field state?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Crop work-order tools registered. |
| Reachable | ✔ | source-verified | Shared inventory/cash/machine gates. |
| Executed | ✔ | source-verified | Work orders bind or queue. |
| Effective | ◐ | source-verified | State mutates; mulch/straw are harvest-side. |
| Observable & recoverable | ✔ | source-verified | Specific refusal codes; no-till policy. |
| Settled & durable | ✔ | source-verified | Field/crop state persists. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`plant_crop` / `fertilise_field` / `spray_crop` / `till_field` → work-order planning → scheduler → `crop-operations.ts` / `tillage-policy.ts` → field state (stand, proteinInputs, residue, compaction) → harvest reads `straw_yielding` residue → observation.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| No-till refuses till | `src/farmbench/engine/tillage-policy.ts` | source-verified | Present (shared) |
| Fungicide/PHI/REI | `src/farmbench/engine/agronomy-spray-efficacy.ts`, `application-constraints.ts` | source-verified | Present |
| Mulch bonus | `src/farmbench/engine/timing-curves.ts:1141` + `mulchCarryStateForField:1186` | source-verified | Present |
| Straw residue recovered | `src/farmbench/engine/crop-completion-harvest.ts:1518-1520` | source-verified | Present |
| Blocked work carry-over | `src/farmbench/engine/scheduler/work-orders.ts` | source-verified | Present |

## Source-verified specifics

- The 265 L/ha reference is provenance-only; the planted rate is 90 lb/ac, so planter calibration is not driven by the L/ha number.
- `straw_yielding` residue is removed from the field when the straw lot is recovered (`crop-completion-harvest.ts:1518`), so `bale_straw` cannot double-count.

## Gaps

- No barley-specific intervention test; mechanics are shared.
- The documented "fungicide timed to heading to suppress Fusarium" is not confirmed to be a required gate rather than an efficacy modifier; recorded as unverified.
