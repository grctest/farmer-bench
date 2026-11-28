# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. SW-01 limits disease failure fidelity.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Mortality removes animal from herd/inventory | `engine/livestock-cohorts.ts`, `livestock-disease.ts:151` | source-verified |
| Disposal (render/bury/compost) is a costed work path | `engine/care.ts`, `engine/livestock-tick.ts` | source-verified |
| Ledger/invariants reject receivable for dead/quarantined animal | `state/invariants.ts:104`, `livestock-sale-gate.ts:274` | source-verified |
| Failed ASF/DON response has no durable reportable-disease state | `livestock-disease.ts:14-27` (SW-01) | source-verified |

## Full trace

- **Public tool/schema:** `record_mortality`/`dispose`; `ship_livestock` guarded by sale gate.
- **Registration/availability:** disposal requires death record; shipping requires sale-gate pass.
- **Handler:** `advanceHerdDisease`/tick mortality reduces head; `saleGateForHerd` excludes dead.
- **Engine mutation:** head reduced; receivable refused; rollback on post-death sale attempt (source-verified guard).
- **Scheduler/Night:** mortality/disposal posted at Night (`tick.ts:80`, `ledger.ts`).
- **Persisted state/invariants:** death stamps; `state/invariants.ts:104`.
- **Observation/alert:** mortality notices in `observe-alerts.ts`; no ASF trace-back deadline (SW-01).
- **Ledger/NAV:** disposal cost once; dead animal excluded from NAV (`scoring.ts`).
- **Exact symbols:** `advanceHerdDisease` `livestock-disease.ts:151`; `livestockSaleGate` `livestock-sale-gate.ts:274`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Dead stock cannot become cash/inventory (pass). Rollback on post-death sale (pass). Reportable-disease failure lacks the specified durable state (SW-01); DON refusal is live (pass).
