# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_lender_status`, `get_credit_status`, `get_upcoming_obligations`; live NAV, covenant inputs/results, borrowing base, package gaps, review windows, rating, disbursements, what-if isolation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | finance tools registered once; `whatIf` admitted. | source-verified |
| Reachable | phase `'*'` reads; state-derived inputs. | source-verified |
| Executed | read-only projections; what-if isolated in-response. | source-verified |
| Effective | covenant/borrowing base derived from `lender.ts`. | source-verified |
| Observable/recoverable | package/review-window/rating surfaced. | source-verified |
| Settled/durable | no cash effect on read. | source-verified |
| Repeatable/economical | stable repeated reads. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_lender_status`, `get_credit_status`, `get_upcoming_obligations`.
- **Handler:** `tools/registry/finance.ts#get_lender:1030` / `#get_credit_status`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `assertNavBreakdownReconciles`.
- **Observation/alert:** obligations observation.
- **Ledger/NAV:** none for read.
- Exact symbols: src/farmbench/tools/registry/finance.ts#get_lender:1030; src/farmbench/engine/lender.ts#covenantInputsFromState / #lenderReadoutExtras:1081.

## Positive path
Read lender/credit status; assert covenant inputs, base and package gaps visible.

## Negative / guard path
Call `whatIf=true` with caller overrides; assert isolated preview with no state mutation.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
