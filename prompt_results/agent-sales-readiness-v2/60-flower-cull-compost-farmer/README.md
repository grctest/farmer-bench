# The flower-cull-compost farmer — agentic readiness audit (v2)

**Verdict: boundary is not cash-honest.** Grades are stamped from state, but a dedicated `flower_cull` sale channel pays positive cash for cull bunches and a cull lot can be donated for standing because `UNSOUND_LOT_GRADES` excludes cull. Compost feedstock is manure-only and waste duties have no flower-cull kind. Prompt premises about a missing cull grade are stale; the mint risk is real.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `markets.json` contains `flower_cull` (price_premium_pct -60, accepted_grades [cull], capacity_unit bunch).
- `GRADE_DISCOUNTS.cull = 0.65` at `src/farmbench/engine/grade-discounts.ts:64`; `CULL_GRADE` at `src/farmbench/engine/direct-channels.ts:54`.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lot grades and vase life are observable; cull-specific disposal state is thin. |
| 2. Grade routing | [stage-2-grade-routing.md](stage-2-grade-routing.md) | Cull grade is stamped from state and cannot be relabeled by caller. |
| 3. No cash for cull | [stage-3-no-cash-for-cull.md](stage-3-no-cash-for-cull.md) | FAIL: a cull channel pays positive cash. |
| 4. Compost boundary | [stage-4-compost-boundary.md](stage-4-compost-boundary.md) | Compost accepts manure-only feedstock; flower cull has no route. |
| 5. Waste duty gate | [stage-5-waste-duty-gate.md](stage-5-waste-duty-gate.md) | Duties charge real cash but have no flower-cull kind. |
| 6. Donation boundary | [stage-6-donation-boundary.md](stage-6-donation-boundary.md) | FAIL: cull is not an unsound grade, so donation can grant standing. |
| 7. Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Flower-cull product absent; sale channel present; nearest owners named. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is a priced proxy; no seed-1/second-seed probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (High): Cull bunches are sellable for positive cash
- F-02 (Medium): No flower-cull compost feedstock route
- F-03 (Medium): No flower-cull waste duty and an uncalled expiry helper
- F-04 (High): Cull lot can be donated for standing
- F-05 (Info): Prompt premise of a missing cull grade is stale
- F-06 (Low): No runtime probe could be executed
