# Stage 6 — Pasture terms

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `lease_pasture` with `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum` enforce mutual exclusivity, convert AUM to acres, bind/materialize the field, record the lease basis and settle rent later?

## Trace

| Element | Value |
|---|---|
| Public tool | `lease_pasture` (`leasesToolEntries`) |
| Engine | `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` |
| Units | acres + rate, or AUM + rate; mutually exclusive forms |
| Conversion | AUM to acres uses the field's grazing basis |
| Binding | field materialized; caller acres overridden by the bound field's acres
| Ignored args | `lease_pasture` returns an empty `ignoredArgs` even though it clamps caller rates and overrides caller acres (FL-6) - a caller cannot tell what was discarded
| Persisted state | agreement with the grazing basis
| Ledger/NAV | rent through `leaseRentNight` (same installment gap applies)
| Invariant | lease/scheduled invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **partial**; Settled pass; Repeatable pass.
