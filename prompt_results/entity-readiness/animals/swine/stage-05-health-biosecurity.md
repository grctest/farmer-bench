# Stage 5 — Health and biosecurity

**Verdict: Partially functional.** Source-verified; runtime not re-probed. Findings SW-01 (High), SW-06 (Medium).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_PATHOGENS` has no ASF/PRRS; no standstill radius/trace-back lock | `engine/livestock-disease.ts:14-27` | source-verified |
| `arrivalStandstill` is generic movement only | `livestock-husbandry.ts`, `livestock-cohorts.ts:1552-1564` | source-verified |
| `recordTreatment`/`withdrawalTicksRemaining` gate sales | `livestock-health.ts:35/:66`, `livestock-cohorts.ts:678-710` | source-verified |
| `feedHazardHealthFactor` (DON/mycotoxin) real health hit | `livestock-ration.ts:313-354` | source-verified |
| Only generic `herd.disease.quarantined`, no dedicated quarantine tool | `livestock-disease.ts:146-148` | source-verified |

## Full trace

- **Public tool/schema:** `record_treatment`, `call_vet`, `get_livestock_movements`, `manage_livestock`; **no** `report_disease` or `quarantine_herd` tool.
- **Registration/availability:** treatment tools reachable; reportable-disease capability has no entry point.
- **Handler:** `advanceHerdDisease` (`:151`) rolls only generic pathogens; `arrivalStandstill` blocks movement generically.
- **Engine mutation:** disease/treatment/withdrawal persist; no trace-back lock state exists.
- **Scheduler/Night:** disease advanced nightly via `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** `disease`, withdrawal ticks; `state/invariants.ts:104`.
- **Observation/alert:** arrival standstill notice only (`observe-alerts.ts:1896-1906`); no ASF/PRRS deadline.
- **Ledger/NAV:** treatment/vet fee posts once; no disease-lock penalty.
- **Exact symbols:** `HERD_PATHOGENS` `livestock-disease.ts:14`; `advanceHerdDisease` `:151`; `recordTreatment` `livestock-health.ts:35`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Reportable-disease standstill/lock is **advertised but dead** (SW-01, High). Treatment/withdrawal and DON refusal live (pass). Bought-in stock cannot be quarantined independently (SW-06). No self-certification path exists (pass).
