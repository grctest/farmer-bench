# Stage 7: Profit and repeatability

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: reconcile cover seed, amendment, field-work, storage and sale costs; test a second cover cycle and year-boundary persistence of multi-year amendments.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Observable | plan-vs-ledger variance | `cropPlanLedgerVariance` (`crop-plan.ts:253`) used `field-work.ts:1903` | source-verified | pass |
| Effective | structured posting attribution | `postingFieldId` (`crop-plan.ts:23-27`) | source-verified | pass |
| Settled | detailed NAV | `computeDetailedNav` (`scoring.ts:1647`) | source-verified | pass |
| Repeatable | amendment persistence across years | amendment records `soil-amendments.ts:221`; invariant `assertExpansionState` | source-verified | pass |
| Effective | rotation memory | `rotationPenaltyForFieldZone` (`field-history.ts:516`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `get_field_budget` (`field-work.ts:1883`) exposes plan variance.
- **Registration/availability:** read-only.
- **Handler:** `cropPlanLedgerVariance` matches postings by the structured `posting.fieldId` (`crop-plan.ts:23-27`, `267`).
- **Engine mutation:** none on read.
- **Scheduler/Night caller:** costs realize through normal work-order completion.
- **Persisted state/invariants:** amendment records and rotation history persist across the year boundary.
- **Observation/alert:** variance is reported as a readout only; the plan never changes cash or yield (`crop-plan.ts:248-252`).
- **Ledger/NAV:** realized lot value and cost are compared to the plan; NAV is the standard detailed NAV.
- **Source symbol:** `cropPlanLedgerVariance` (`crop-plan.ts:253`).
- **Evidence class:** source-verified; economic outcome **not established**.

## Result

The plan/ledger reconciliation is advisory and structurally attributed. Multi-year amendment persistence is invariant-checked. Persona profitability and a second-cycle economic result are not established without a fixed-seed run.

Enhancement pass: the "structured posting attribution" row is only partly right. Postings are matched by structured `fieldId`, but only harvest repair postings carry one (`crop-completion-harvest.ts:284`, `:325`) and realized lot value is not field-scoped (`crop-plan.ts:276-278`). See NEW-01 in [findings-and-fixes.md](findings-and-fixes.md). The advisory-readout verdict is unchanged.
