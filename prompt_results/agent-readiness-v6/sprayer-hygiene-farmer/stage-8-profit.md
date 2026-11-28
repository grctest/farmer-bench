# Stage 8 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Whether the 365-day year rewards clean equipment through efficacy, yield, fines and rework; technical support versus persona economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring/status readers exposed. | source-verified |
| Reachable | terminal state reachable only via a full dispatcher run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | fines/costs post through `ledger.ts#postLedgerEntry`; efficacy reaches production. | source-verified |
| Observable/recoverable | NAV/scoring reads project persisted truth. | source-verified |
| Settled/durable | `computeNav`, `scoreFarmRun`, `assertStateInvariants`. | source-verified |
| Repeatable/economical | second changeover/spray cycle source-supported; persona NAV unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read; settlement from earlier stages.
- **Scheduler/Night caller:** Night compliance fines feed ledger.
- **Persisted state/invariants:** `assertSprayerHygieneState`, `assertStateInvariants`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** cash/inventory/NAV once-only; contamination debit caps efficacy.
- Exact symbols: src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun; src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path
A fixed-seed 365-day hygiene season ends with higher net NAV than the override control.

## Negative / guard path
The seed-1 scripted reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-36-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
