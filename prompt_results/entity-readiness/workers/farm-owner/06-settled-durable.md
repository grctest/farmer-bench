# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Owner labour posts no wage | `ownerLaborCostCents` returns 0; Night settlement handles any `W-owner` row by zeroing pay and stamping `lastSettledPayCents` at zero cost (`src/farmbench/engine/labor-system.ts:698-708`; `src/farmbench/engine/labor.ts:645-650`) | source-verified |
| Hired pay settles once | Night accrues to `wagesPayableCents`; `pay_payroll` is the single cash debit (`lat.md/machinery-labor.md`; `laborPayrollToolEntries`) | source-verified (documented + registry) |
| Hierarchy invariants | `assertOrgHierarchy` rejects duplicate owner, cycles, unknown managers, over-span (`delegation.ts:144-230`) | source-verified |
| Wellbeing persists across ticks | `extendedSystems.wellbeing` is part of `FarmState` (`src/farmbench/engine/state/types.ts:205-215`) and validated by invariants | source-verified |
| Year boundary | no owner-specific reset code was found outside the Night daily reset `labor-system.ts:423` | source-verified (absence) |

## Trace

- Public tool/action: `pay_payroll`, phase advance.
- Registry entry: `laborPayrollToolEntries`.
- Schema: payroll args.
- Availability predicate: labour domain.
- Handler: payroll handler.
- Engine mutation: cash debit and wage payable drawdown.
- Scheduler/Night caller: `createLaborSystem`.
- Persisted state/invariants: `labour.wagesPayableCents`, `extendedSystems.wellbeing`.
- Observation/alert: payroll notices.
- Ledger/NAV settlement: wages expense and cash.
- Exact source symbols: `settleWorkerPay`, `assertOrgHierarchy`, `assertStateInvariants`.
- Evidence class: source-verified.

## Assessment

Partial. Settlement is once-only for hired hands and zero for the owner, but the owner's daily seam is not part of the persisted labour invariants (OWN-A2), and the 12 h cap is only enforced at activation and on Night overtime (OWN-A1).
