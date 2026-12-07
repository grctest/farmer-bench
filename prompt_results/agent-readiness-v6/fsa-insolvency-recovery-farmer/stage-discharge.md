# Stage 4: Discharge

`debtDischarge` clears eligible debt once and the ledger balances.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_insolvency_status` observe only. |
| Schema | `dischargedCents`, `remainingDebtCents` in output. |
| Registration/availability | `finance.ts:1502`. |
| Handler | `debtDischarge` called from `insolvencyRecovery` (`fsa.ts:277`). |
| Engine mutation | **None.** Returns `{remainingCents, dischargedCents}`; `state.finance.debtCents` is never reduced. |
| Scheduler/Night caller | None. |
| Persisted state/invariants | No persisted discharge record on `FarmState`. |
| Observation/alert | Values shown read-only; bankrupt `get_*` reads remain callable (`src/farmbench/runner/invoke-guards.ts:18`). |
| Ledger/NAV | No ledger posting; no balancing entry. |
| Source symbol | `src/farmbench/engine/fsa.ts#debtDischarge` (229). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: observe only.
2. Registration: single.
3. Availability: always.
4. Handler: `discharged = min(owed, recovered)` per asset in priority order.
5. Engine mutation: pure function; no state write.
6. Night: none.
7. Invariants: no terminal/debt field validated.
8. Observation: reported in tool output.
9. Ledger/NAV: no entries are posted for discharge.
10. Evidence: source-verified.

## Findings

See FSA-03 (Medium) in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

Partially functional: discharge arithmetic is correct and single-pass, but it is not applied to state or ledger. "Clears eligible debt once and the ledger balances" is not implemented as a mutation.
