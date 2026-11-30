# Stage 7 — Profit — preventive herd-health farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:70,131,146`; `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |
| Repeatable and economical | not verifiable | no fixed-seed 365-day run | not re-probed |

## Complete trace

Scheduling/diagnostic/veterinary costs, disease and quarantine outcomes, treatment withdrawal, blocked sales, herd value, cash and NAV reconcile through the ledger/scoring seam. The prior PHH-12 lane sub-claim is **RESOLVED**: `v6-herd-health-programme-farmer` is registered and runnable, but it is an admitted 90-day `proxy:true` synthetic-lot lane and does not price programme coverage. Technical support is reported separately from economics; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- **PHH-12 — RESOLVED** (named proxy lane now exists; economics still not priceable from source).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
