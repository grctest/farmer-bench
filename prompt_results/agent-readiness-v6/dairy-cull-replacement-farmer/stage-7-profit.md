# Stage 7 — Profit (dairy-cull farmer)

**Stage verdict: Not verifiable.** Source confirms milk, cull receipts, replacement cost, inventory/receivables, cash and NAV settle; persona profitability is not established.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Cull receipts/replacement cost/NAV settle | `postLedgerEntry:141`, `scoreFarmRun:968`, `livestockNavValueCents` (`zone-observability.ts`) | source-verified | pass (mechanics) |
| Head/value removal, receivables, cash/ledger agreement | `assertStateInvariants:115` | source-verified | pass |
| Turnover counterfactual | lens `45-cull-cow-sale-farmer` (seed 3, metric nav) `docs/reference/scripted-year-baseline.json` | committed-artifact | DC-03 (Low) |

## Complete trace

- **Public tools / registration / handlers:** buy, cull and sale tools above.
- **Engine → Night → settlement:** `advanceHerdForTick`, `postLedgerEntry:141`, `scoreFarmRun:968`.
- **Persisted state / invariants:** bounded records, `assertLivestock`, `assertStateInvariants:115`.
- **Observation / alerts:** cull/replacement readouts.
- **Ledger / NAV:** one posting per sale.
- **Repeatability:** not runtime-probed.

**DC-03 (Low):** publish a fixed-seed turnover lens with a reviewed floor. Positive: disciplined turnover shows a positive productive-head/NAV delta. Negative: overpaying/overholding shows empty-stall and fee losses. Economic viability remains **Not verifiable**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) DC-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
