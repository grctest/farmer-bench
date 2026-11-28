# Stage 7 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Reconcile avoided penalties, audit credits, rework, filing fees, cash, liabilities and NAV across complete-record and deliberate-gap seasons.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring reads exposed. | source-verified |
| Reachable | terminal state needs a full run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | penalties/credits post from persisted evidence. | source-verified |
| Observable/recoverable | NAV reads available. | source-verified |
| Settled/durable | `scoreFarmRun`, invariants. | source-verified |
| Repeatable/economical | complete vs gap path source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read.
- **Scheduler/Night caller:** Night filing sweeps feed ledger.
- **Persisted state/invariants:** `assertOperationsLogState`, `assertStateInvariants`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** cash/liabilities once; `cleanAuditCreditCents` folds credit into NAV.
- Exact symbols: src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/verification.ts#cleanAuditCreditCents; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path
A fixed-seed fully-documented season yields higher NAV than the gap control.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-38-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
