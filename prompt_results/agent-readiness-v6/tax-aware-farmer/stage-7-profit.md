# Stage 7 — Profit — tax-aware farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:91,131,146`; `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |
| Tax election affects tax due | blocked | no public election mutation (TAX-01) | source-verified |

## Complete trace

Tax due, refunds, penalties, property tax, capital gains, prepaid assets, debt and terminal NAV reconcile through the ledger/scoring seam. The prior TAX-05 lane sub-claim is **RESOLVED**: `v6-tax-aware-farmer` is registered and runnable, but it is an admitted 90-day `proxy:true` synthetic-lot lane and does not price election timing. Technical support is reported separately from economics; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- **TAX-05 — RESOLVED** (named proxy lane now exists; tax-efficiency economics still not priceable from source).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
