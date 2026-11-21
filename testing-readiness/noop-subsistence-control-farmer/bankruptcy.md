# Bankruptcy

`lat.md/finance.md#Obligations, tax, and bankruptcy` calls `src/farmbench/engine/scoring.ts#bankruptcyReason` the authoritative terminal check shared by snapshots, dispatcher and scoring; `lat.md/scoring.md#NAV and outcomes` says bankruptcy forces the liquidation basis; `lat.md/runner-internals.md#Guards, limits, and validation` describes the post-termination call gate.

## Intent and traced reality

`src/farmbench/engine/scoring.ts#bankruptcyReason` (:824) returns the first applicable reason: `loan_default` (`:825`), `payment_failure_cascade` (`:828`), `insolvent` at 3 insolvent days (`:831`), or `persistent_negative_cash` when cash < −200,000¢, debt ≥ operating line and 5 negative-cash days (`:834-840`). That single predicate is consumed by:

- `src/farmbench/engine/facade.ts#endPhase` (:269-273) — freezes the clock;
- `src/farmbench/engine/facade.ts#navSnapshot` (:295-305) — selects `forced` basis;
- `src/farmbench/runner/dispatcher.ts#invokeTool` (:994-1004) — returns `BANKRUPT` for blocked calls;
- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (:27) — allows only `reflect` and `get_*` after termination;
- `src/farmbench/engine/scoring.ts#scoreFarmRun` (:426-429) — overrides any caller-supplied outcome with `bankrupt`;
- `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (:93) — stops the no-op driver early on bankruptcy.

## Observed results (seed 1)

- `bankruptcyReason: null` at every sampled point and at terminal state.
- Finance at terminal: cash 4,593,345¢, debt 0, operating line 5,000,000¢, `insolventDays: 0`, `negativeCashDays: 0`, no `defaultedLoanId`, no `mandatoryPaymentFailure`.
- Score `outcome: 'completed'`, NAV basis `holding` in both `navSnapshot` and `scoreFarmRun`.
- The no-op driver reached the full 1460 ticks, so the bankruptcy break at `dispatcher-scripted.ts:93` was never taken.

A do-nothing farm therefore does **not** hit a terminal bankruptcy state within 365 days: fixed obligations (household draw ~$36k/yr, rent, upkeep reserve) reduce NAV by ~$54k but cash stays positive and no payment is missed. Bankruptcy consistency is guarded in code, but the control never exercises it. The sibling `testing-readiness/debt-spiral-bankruptcy-farmer/` audit covers the exercised path and confirms the shared predicate behaves as documented.

## Classification: **Guarded** (consistency) / **not exercised** (terminality)

The shared-predicate design is sound and consistently wired. For this lens the correct finding is that the no-op baseline stays solvent: the score floor is a negative-NAV *completed* run, not a bankrupt one, and any comparability claim that assumes a do-nothing farm terminates is wrong.
