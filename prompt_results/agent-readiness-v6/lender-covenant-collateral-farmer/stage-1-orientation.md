# Stage 1: Orientation — lender-covenant collateral farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Live NAV, covenant inputs/results, borrowing base, package gaps, review windows, rating, pending disbursements and what-if isolation.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_lender_status`, `get_credit_status`, `get_upcoming_obligations` in finance/finance-credit groups | source-verified |
| Provider schema / fallback | `whatIf`, `rating`, `guaranteePct`, `product`, `amountCents` keys registered | source-verified |
| Dispatcher validation | Reads; `whatIf` guarded by an explicit boolean | source-verified |
| Handler | `finance.ts:1044` calls `covenantInputsFromState(state, navCents)`; `:936-989` isolates what-if overrides | source-verified |
| Engine mutation | None on reads | source-verified |
| Scheduler / Night caller | Night lending pass writes covenant/package state consumed by reads | source-verified |
| Persisted state / invariants | `assertStateInvariants`, `assertNavBreakdownReconciles` | source-verified |
| Observation / alert | `observe.ts#buildObservation` publishes lender deadlines and enabling tools | source-verified |
| Ledger / NAV / scoring | NAV from `scoring.ts#assembleNav`; no posting on reads | source-verified |

## Positive path

The agent sees state-derived ratios, package gaps, review windows and pending disbursements, and can run a what-if without mutating state.

## Negative / guard path

Caller rating/product/amount outside `whatIf` are ignored and echoed in `ignoredArgs` (`:985`), so planning cannot forge a bankable rating.

## Exact source citations

- `src/farmbench/tools/registry/finance.ts:936-989,1044`
- `src/farmbench/engine/lender.ts#covenantInputsFromState`, `#covenantResults`, `#lenderPackageStatus`, `#borrowingBaseFromState`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; what-if isolation is explicit in the handler.
