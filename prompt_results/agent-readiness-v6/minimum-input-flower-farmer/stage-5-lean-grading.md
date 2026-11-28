# Stage 5 — Lean grading — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `process_harvest_lot`, `build_postharvest_line` | `engine/postharvest.ts#processHarvestLot`, `#buildPostharvestLine` | generic lot/line tools; flower grade is minted at harvest | source-verified |
| Reachable | no-line path | `engine/postharvest.ts` | generic path exists; flower lots need not pass a flower-specific line | source-verified |
| Effective | downgrade for skipped inputs | `engine/flower-quality.ts#flowerHarvestGrade`, `GRADE_DISCOUNTS` | lower quality maps to florist_b/c/cull with haircuts | source-verified |
| Settled | positive-quantity lot | `crop-completion.ts:1367` | `bunch` lot with positive quantity and state-derived value | source-verified |

## Trace

- **Exposed / reachable:** a cut produces a graded flower lot without a dedicated flower line.
- **Executed / effective:** skipped inputs degrade grade through accumulated quality; caller cannot regrade by label.
- **Settled:** positive-quantity graded lot is minted; cull lots have no outlet (MI-06).
- **Repeatable:** no runtime replay.

## Gaps

- MI-06 (High): cull lots unsellable — the low-grade strategy's output cannot all be liquidated.

## Verdict rationale

Lean grading produces a sellable lower-grade lot for florist_a/b/c, but the cull tail has no market.
