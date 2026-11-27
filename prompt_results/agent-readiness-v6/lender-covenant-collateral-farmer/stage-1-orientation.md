# Stage 1 — Orientation

## Stage verdict

Partially functional. Lender/credit/obligation status tools are registered, state-derived and expose what-if isolation; no fixed-seed run verified the envelopes (source-verified; runtime not re-probed).

## Scope

Verify `get_lender_status`, `get_credit_status` and `get_upcoming_obligations` show live NAV, covenant inputs/results, borrowing base, package gaps, review windows, rating, pending disbursements and what-if isolation.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | All three tools in `src/farmbench/tools/registry/finance.ts#financeToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `whatIf`, `documents`, `collateralValueCents`, `guaranteePct` in fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; overrides gated behind `whatIf`. | source-verified |
| Handler | `financeToolEntries` invokes; `src/farmbench/engine/lender.ts#covenantInputsFromState`, `#covenantResults`. | source-verified |
| Engine mutation | Read-only; what-if does not mutate state. | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | `state.finance`, `state.lender`, `state.credit`; `assertStateInvariants`, `assertNavBreakdownReconciles`. | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts` publishes lender review/covenant deadlines with enabling tools at :657-679. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

An agent reads lender status to see state-derived covenant results, borrowing base and package gaps, and uses `whatIf=true` to preview rating/collateral changes without mutating state.

## Negative / guard path

Caller rating/amount/document overrides are ignored unless `whatIf` is set; unknown fields are rejected by schema validation.

## Citations

`src/farmbench/tools/registry/finance.ts#financeToolEntries`; `src/farmbench/engine/lender.ts#covenantInputsFromState`, `#covenantResults`, `#guaranteePricingCents` (:818); `src/farmbench/engine/observe-alerts.ts:657-679`.

## Stage findings

Earlier lender-blind observation is closed in current source: `noticeEnablingTool` maps lender codes at `observe-alerts.ts:1423-1447` (source-verified).
