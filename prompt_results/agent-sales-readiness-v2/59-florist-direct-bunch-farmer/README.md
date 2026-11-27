# The florist-direct-bunch farmer — agentic readiness audit (v2)

**Verdict: all suspected dead seams are live; prompt premise about a missing florist channel is stale.** `markets.json` now has `florist_direct` with bunch units and accepted grades, and `sell_direct` settles a standing-scaled engine quote, enforces grade, capacity and labour, and rejects caller price/grade. Remaining defects are readout/settlement premium drift and proxy-only season evidence.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `florist_direct` channel exists at `src/farmbench/catalog/data/markets/markets.json` with crop ids cut_flowers/sunflower_flowers, capacity_unit bunch, accepted_grades florist_a/b/c, labour 2 min/bunch.
- `GRADE_DISCOUNTS` florist_a/b/c and cull are defined at `src/farmbench/engine/grade-discounts.ts:59-64`.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots, grades, standing, capacity, labour and certification are exposed. |
| 2. Accepted grades | [stage-2-accepted-grades.md](stage-2-accepted-grades.md) | State-derived grade gates the sale; caller grade ignored. |
| 3. Standing premium | [stage-3-standing-premium.md](stage-3-standing-premium.md) | Standing-scaled engine quote is what settles. |
| 4. Daily bunch capacity | [stage-4-daily-bunch-capacity.md](stage-4-daily-bunch-capacity.md) | Daily cap enforced with explicit CAPACITY_EXCEEDED. |
| 5. Bunching labour | [stage-5-bunching-labour.md](stage-5-bunching-labour.md) | Labour debited to cash from a live hourly constant. |
| 6. Standing feedback | [stage-6-standing-feedback.md](stage-6-standing-feedback.md) | Delivery outcome is state-derived and feeds the next premium. |
| 7. Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Florist channel and bunch grade wiring exist; prompt absence claim stale. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is a priced proxy; no seed-1 or second-seed probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (Medium): Channel readout premium does not match settlement premium
- F-02 (Medium): Committed florist evidence is a priced proxy
- F-03 (Info): Prompt premise of missing florist channel is stale
- F-04 (Low): No fixed-seed or second-seed probe could be executed
