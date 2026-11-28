# Stage 9 — When to sell or cull, and price by grade

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sell at 140 kg / ~120 d, healthy, outside all withdrawals | `engine/livestock-growth.ts:75-86`, `livestock-cohorts.ts:678-710` | source-verified |
| `cullClassForHerd` ages sows at 900 d under 0.4 replacement | `livestock-cohorts.ts:1424-1466` | source-verified |
| Spot/processor/contract all route through `livestockSaleGate` | `livestock-sale-gate.ts:274`, `engine/markets.ts` | source-verified |
| No buyer overrides grade/price; withdrawal/quarantine unsellable | `markets.ts:1284-1287`, `livestock-cohorts.ts:1515-1650` | source-verified |

## Full trace

- **Public tool/schema:** spot/processor/contract sale actions; `cull_class` read.
- **Registration/availability:** all outlets require a sale-gate pass.
- **Handler:** `cullClassForHerd` (`:1383`) → `aged_sow`/`prime`; `saleGateForHerd` (`:1493`) applies withdrawal; `livestockSaleGate` (`:274`) enforced per outlet.
- **Engine mutation:** cull removes head; sale posts cash/receivable once; no grade override.
- **Scheduler/Night:** settlement at Night (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot grade/weight, head; `state/invariants.ts:104`.
- **Observation/alert:** cull-ready/withdrawal notices in `observe-alerts.ts`.
- **Ledger/NAV:** graded price × lb; cash once; cull distinct from market pork.
- **Exact symbols:** `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Cull of aged/unproductive/poor-condition sows live (pass, resolved). Every outlet shares the gate (pass). Withdrawal/quarantine/standstill unsellable — note reportable standstill itself is absent (SW-01). Too-late burns feed past FCR 3.0 (source arithmetic).
