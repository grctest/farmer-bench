# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Dead/injured dog stops protecting on next tick | `predation.ts:268-290/:406-413` | source-verified |
| Mortality removes dog from working count; disposal carries cost | `livestock-disease.ts:151`, `engine/care.ts`, `ledger.ts` | source-verified |
| Ledger/invariants reject receivable for dead dog | `livestock-sale-gate.ts:274`, `state/invariants.ts:104` | source-verified |
| Rollback for chore/control registration with dead dog | `species-husbandry.ts:287`, `predation.ts:399-401` | source-verified |

## Full trace

- **Public tool/schema:** `record_mortality`/`dispose`; `perform_species_chore` guarded by live dog.
- **Registration/availability:** disposal requires death record; chore requires live dog.
- **Handler:** `advanceHerdDisease`/tick mortality reduces head; `assignedGuardianReduction` reads health/head so effect vanishes.
- **Engine mutation:** head reduced; no receivable; risk recomputed next tick.
- **Scheduler/Night:** mortality/disposal posted at Night (`tick.ts:80`, `ledger.ts`).
- **Persisted state/invariants:** death stamps; `state/invariants.ts:104`.
- **Observation/alert:** mortality notices in `observe-alerts.ts`; protected herd faces higher losses.
- **Ledger/NAV:** disposal cost once; dead dog excluded from NAV.
- **Exact symbols:** `assignedGuardianReduction` `predation.ts:268`; `advanceHerdDisease` `livestock-disease.ts:151`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Dead dog stops protecting (pass). No cash from dead dog (pass). Protected enterprises immediately face higher losses on next tick (pass at source). Rollback specific (pass).
