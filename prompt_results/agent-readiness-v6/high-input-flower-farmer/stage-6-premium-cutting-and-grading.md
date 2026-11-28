# Stage 6 — Premium cutting and grading — high-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | repeat `harvest_field` | `engine/crop-completion.ts#applyFlowerHarvestCompletion` | flowering cut windows + persisted cut count | source-verified |
| Effective | premium grade | `engine/flower-quality.ts#flowerHarvestGrade`, `engine/flower-contract.ts#FLOWER_GRADES`, `engine/grade-discounts.ts#GRADE_DISCOUNTS` | florist_a/b/c/cull with haircuts; state-derived | source-verified |
| Exposed | `build_postharvest_line`, `process_harvest_lot` | `engine/postharvest.ts` | generic lines/lots; no premium-flower grade table beyond `FLOWER_GRADES` | source-verified |
| Settled | shelf life | `engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `engine/flower-quality.ts#advanceFlowerQuality` | vase-life decay live | source-verified |

## Trace

- **Exposed / reachable:** repeated cuts in flowering windows; each mints a unique `bunch` lot.
- **Executed / effective:** grade from stand health, not caller label; premium price via `GRADE_DISCOUNTS`.
- **Settled / durable:** grade/vase-life persisted on lot.
- **Repeatable:** cut counter supports multiple cuts per year.

## Gaps

- AUD-02 (Medium) heat not flower-specific; HI-06 (High) cull stems have no outlet.

## Verdict rationale

Premium grading is live; the cull tail and heat-rule gap prevent full functionality.
