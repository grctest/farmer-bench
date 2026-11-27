# Stage 2 — Leasing (pasture-grazing farmer)

## Stage verdict

**Partially functional.** `lease_pasture` converts AUM, binds/materializes a field, records basis and rent schedule and guards duplicate leases; rates remain caller-declared.

## Scope

`lease_pasture` with `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`; mutual exclusivity, AUM conversion, field/parcel materialization, lease basis, rent schedule and duplicates.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `lease_pasture` M/A/E in `src/farmbench/tools/registry/leases.ts#leasesToolEntries:533`; required alternatives in `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified |
| Provider schema / aliases | `acres`/`animalUnitMonths`/`animal_unit_months`, `rateCentsPerAcre`/`rateCentsPerAum` aliases | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool`, schema anyOf, handler `grazingLeaseCents` try/catch | source-verified |
| Handler | `leases.ts:539-655` computes rent, acres (AUM × `GRAZING_ACRES_PER_AUM`), field binding, lease record with `basis` and two installments | source-verified |
| Engine mutation | `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` settles installments | source-verified |
| Persisted state / invariants | Leased parcel + field `pastureAcres`/`forageKgHa`; `assertStateInvariants` | source-verified |
| Observation | `get_lease_status`, `get_field_status` | source-verified |
| Ledger / NAV / scoring | Rent posting through `postLedgerEntry`; `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | source-verified |

## Positive path

A per-AUM lease creates a `PASTURE-n` agreement with `basis:'per_aum'`, records `animalUnitMonths`/`rateCentsPerAum`, materializes a field with `pastureAcres` and `forageKgHa`, and schedules two rent installments.

## Negative / guard path

Both bases together throw in `grazingLeaseCents` and return `VALIDATION_ERROR`; an existing field binding uses the field's acres; a blank caller `parcelId` prevents the generated id fallback. Rates are caller-chosen, allowing near-zero rent (PG-81-5).

## Citations

`src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`, `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- PG-81-5 — Medium — per-acre/per-AUM rates are caller-declared; clamp to a published grazing band or derive from state.
