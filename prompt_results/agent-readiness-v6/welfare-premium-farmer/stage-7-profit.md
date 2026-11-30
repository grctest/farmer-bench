# Stage 7 — Profit — welfare-premium farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:49,131,146`; `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |
| Welfare premium priced into cash | source-supported | `settledLotPriceCents` + state-derived welfare multiplier | source-verified |

## Complete trace

Care, housing, training, transport, disposal and treatment costs reconcile against premium cash, blocked sales, mortality and terminal NAV. The prior WP-02 lane sub-claim is **RESOLVED**: `v6-welfare-premium-farmer` is registered and runnable, but it is an admitted 90-day `proxy:true` synthetic-lot lane and does not realize a welfare premium. Technical support is reported separately from economics; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- **WP-02 — RESOLVED** (named proxy lane now exists; premium economics still not priceable from source).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
