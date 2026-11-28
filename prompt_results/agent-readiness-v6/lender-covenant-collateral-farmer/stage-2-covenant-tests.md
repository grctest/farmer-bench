# Stage 2 — Covenant tests

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
Read-only previews versus Night check; day/package prerequisites, state-derived ratios, breach ordering, waiver fees, rate step-ups, cure/default timing, repeated-night idempotency.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | covenant reads/Night caller present. | source-verified |
| Reachable | day/package prerequisites. | source-verified |
| Executed | `checkLenderCovenants` + `covenantsNight` run. | source-verified |
| Effective | fees/rate/default mutate from state-derived results. | source-verified |
| Observable/recoverable | breach results surfaced with remedies. | source-verified |
| Settled/durable | one charge per breach; Night dedupe. | source-verified |
| Repeatable/economical | repeated-night idempotency. | source-verified |

## Complete trace
- **Tool/action and schema:** lender status reads.
- **Handler:** `finance.ts#get_lender` preview.
- **Engine mutation:** `lender.ts#checkLenderCovenants` / `#covenantResults` / `#covenantRemedy`.
- **Scheduler/Night caller:** `finance/lending-night.ts#covenantsNight`.
- **Persisted state/invariants:** application markers bound.
- **Observation/alert:** breach notices.
- **Ledger/NAV:** waiver/default fee posted once.
- Exact symbols: src/farmbench/engine/lender.ts#covenantInputsFromState / #covenantResults / #covenantRemedy / #checkLenderCovenants; src/farmbench/engine/finance/lending-night.ts#covenantsNight.

## Positive path
Meet all covenants; assert no breach and no fee.

## Negative / guard path
Breach a ratio twice; assert one fee and one default event on repeated nights.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
