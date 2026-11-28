# Stage 7 — Credit access

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Reconcile applications, disbursements, term loans, operating line, interest, waiver/default fees, cash, debt, receivables and NAV across clean, breached and denied-credit seasons.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring reads exposed. | source-verified |
| Reachable | terminal state needs a full run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | credit/cash/debt post from persisted state. | source-verified |
| Observable/recoverable | NAV reads available. | source-verified |
| Settled/durable | `assertNavBreakdownReconciles`, invariants. | source-verified |
| Repeatable/economical | three arms source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read.
- **Scheduler/Night caller:** Night interest/disbursement feed ledger.
- **Persisted state/invariants:** pledged-asset treatment; `assertNavBreakdownReconciles`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** balanced postings; liabilities in NAV.
- Exact symbols: src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun / #assertNavBreakdownReconciles; src/farmbench/engine/finance.ts#settleDueCreditDisbursements; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path
A fixed-seed covenant-keeping season yields higher NAV than breach/denial controls.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-43-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
