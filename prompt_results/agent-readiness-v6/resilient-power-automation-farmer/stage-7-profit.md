# Stage 7 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Reconcile automation capital, service, fuel, protected yield, avoided shrink, cash and NAV across repeated outages and a no-backup control.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring reads exposed. | source-verified |
| Reachable | terminal state needs a full run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | fuel/capital/repair post from persisted state. | source-verified |
| Observable/recoverable | NAV reads available. | source-verified |
| Settled/durable | `assembleNav`, invariants. | source-verified |
| Repeatable/economical | outage/no-backup paths source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read.
- **Scheduler/Night caller:** Night fuel/shrink feed ledger.
- **Persisted state/invariants:** `assertStateInvariants`, `assertInfrastructureState`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** one posting per event; residuals with haircuts.
- Exact symbols: src/farmbench/engine/scoring.ts#assembleNav / #scoreFarmRun; src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path
A fixed-seed backup season yields higher NAV than the no-backup control.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-39-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
