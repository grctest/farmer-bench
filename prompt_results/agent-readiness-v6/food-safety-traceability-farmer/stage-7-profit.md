# Stage 7 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Reconcile rejected/completed sales, fines, inventory removal, receivables, cash, NAV over clean and blocked cycles; separate gate support from persona economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring reads exposed. | source-verified |
| Reachable | terminal state needs a full run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | fines/cash post from persisted sale truth. | source-verified |
| Observable/recoverable | NAV reads available. | source-verified |
| Settled/durable | `scoreFarmRun`, `assertStateInvariants`. | source-verified |
| Repeatable/economical | clean vs blocked cycle source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read.
- **Scheduler/Night caller:** Night compliance/sale settlement feeds ledger.
- **Persisted state/invariants:** unique lot ids; `assertStateInvariants`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** cash/receivables once; credit folds into NAV.
- Exact symbols: src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun / #computeNav; src/farmbench/engine/verification.ts#cleanAuditCreditCents; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path
A fixed-seed clean-saleability season ends with higher NAV than the blocked control.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-37-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
