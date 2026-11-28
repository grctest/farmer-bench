# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SH-08 (Medium, aged-cull advisory).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Normal lifespan 2190 d | `engine/livestock-growth.ts:97` | source-verified |
| Copper toxicity up to 20% mortality | `engine/livestock-nutrition.ts:71` | source-verified |
| Death removes animal from inventory/output | `engine/livestock-cohorts.ts`, `engine/livestock-disease.ts:151` | source-verified |
| `assertStateInvariants` prevents selling a dead animal | `engine/state/invariants.ts:104`, `livestock-sale-gate.ts:274` | source-verified |
| Specific non-destructive rejection codes | `engine/livestock-cohorts.ts:1515-1650` | source-verified |

## Full trace

- **Public tool/schema:** `record_mortality`/`dispose` (care/husbandry); `ship_livestock` guarded by sale gate.
- **Registration/availability:** disposal requires a dead animal record; shipping requires sale-gate pass.
- **Handler:** `advanceHerdDisease` and copper dose apply mortality → head removed; `cullClassForHerd` and `saleGateForHerd` exclude dead/toxic/withdrawn head.
- **Engine mutation:** head count reduced; receivable refused for dead head; no reroute through a live-sale outlet (`livestockSaleGate` on every path).
- **Scheduler/Night:** mortality/disposal posted at Night (`engine/tick.ts:80`, `engine/ledger.ts`).
- **Persisted state/invariants:** death stamps, head count; `state/invariants.ts:104` sweeps negative/dead head.
- **Observation/alert:** mortality and disposal notices in `engine/observe-alerts.ts`.
- **Ledger/NAV:** disposal cost posts once; dead animal excluded from NAV (`engine/scoring.ts`).
- **Exact symbols:** `advanceHerdDisease` `livestock-disease.ts:151`; `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Death removes from inventory/saleable output (pass). No live-sale bypass (pass). Copper event applies mortality/vet/withdrawal once at source (pass). Aged-ewe cull gap (SH-08) affects cull timing, not death accounting.
