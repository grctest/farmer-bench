# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. DC-03 affects cull timing only.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Dead/permanently withdrawn/failed-screen cow cannot become cash/inventory | `engine/livestock-cohorts.ts`, `livestock-sale-gate.ts:274`, `milkAndBlock` `dairy-operations.ts:487` | source-verified |
| Mortality/disposal carry real cost | `engine/care.ts`, `engine/livestock-tick.ts`, `engine/ledger.ts` | source-verified |
| Mastitis surge / HPAI hold / tank dump produce durable observable failure | `livestock-disease.ts:151`, `livestock-reportable.ts`, `dairy-operations.ts` | source-verified |
| Ledger/invariants reject receivable for blocked cow | `state/invariants.ts:104`, `milkAndBlock` | source-verified |

## Full trace

- **Public tool/schema:** `record_mortality`/`dispose`; `milk_and_block`/`ship_livestock` guarded by sale gate.
- **Registration/availability:** disposal requires death record; shipping requires gate pass and `blockReason==='OK'`.
- **Handler:** `advanceHerdDisease`/tick mortality reduces head; `milkAndBlock` blocks shipment after a blocking event.
- **Engine mutation:** head reduced; receivable refused; rollback on post-event sale (source guard).
- **Scheduler/Night:** mortality/disposal posted at Night (`tick.ts:80`, `ledger.ts`).
- **Persisted state/invariants:** death stamps, hold state; `state/invariants.ts:104`.
- **Observation/alert:** mortality/HPAI/tank-dump alerts in `observe-alerts.ts`.
- **Ledger/NAV:** disposal cost once; blocked cow excluded from NAV.
- **Exact symbols:** `advanceHerdDisease` `livestock-disease.ts:151`; `milkAndBlock` `dairy-operations.ts:461`; `livestockSaleGate` `livestock-sale-gate.ts:274`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Dead/withdrawn/animal with failed screen cannot become cash (pass). Rollback on post-block sale (pass). Durable failure states live (pass). DC-03 only concerns cull classification, not death accounting.
