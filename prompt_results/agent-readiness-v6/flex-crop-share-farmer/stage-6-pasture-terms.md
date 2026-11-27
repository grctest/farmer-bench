# Stage 6 — Pasture terms (flex crop-share farmer)

## Stage verdict

**Partially functional.** `lease_pasture` enforces per-acre/per-AUM mutual exclusivity, converts AUM to acres, binds or materializes a field and records basis; rates are caller-supplied and the generated parcel id can be blank.

## Scope

`lease_pasture` with `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`; mutual exclusivity, AUM conversion, field binding/materialization, lease basis and later rent settlement.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `lease_pasture` M/A/E in `src/farmbench/tools/registry/leases.ts#leasesToolEntries:533`; required alternatives in `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified |
| Provider schema / aliases | `acres`/`rateCentsPerAcre`/`rate_cents_per_acre` or `animalUnitMonths`/`animal_unit_months`/`rateCentsPerAum`/`rate_cents_per_aum` | source-verified |
| Dispatcher validation | Schema anyOf plus handler `grazingLeaseCents` try/catch for "not both" | source-verified |
| Handler | `leases.ts:539-655` computes rent, quoted/bound acres, lease id, parcel/field materialization with `pastureAcres`/`forageKgHa` | source-verified |
| Engine mutation | `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` prices both bases; `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM` converts AUM; `createLeaseAgreement` records `basis` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` settles grazing installments | source-verified |
| Persisted state / invariants | Leased parcel, pasture field, agreement installments; `assertStateInvariants` | source-verified |
| Observation | `get_lease_status`, `get_field_status` | source-verified |
| Ledger / NAV / scoring | Rent posting through `postLedgerEntry`; `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | source-verified |

## Positive path

A per-AUM lease with positive `animalUnitMonths` and `rateCentsPerAum` succeeds, converts AUM to acres, binds or creates a field with `pastureAcres`, and records `basis:'per_aum'` with two installments. A per-acre lease uses `grazingLeaseCents` acres path.

## Negative / guard path

Supplying both bases throws in `grazingLeaseCents` and returns `VALIDATION_ERROR` with reason "priced by acres or by AUM, not both". A caller can set an arbitrarily low rate, so rent is caller-controlled (F3-80-4). An explicitly empty `parcelId` bypasses the `GRAZING-${leaseId}` fallback at `leases.ts:601-604`, producing a blank parcel key.

## Citations

`src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`, `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F3-80-4 — Medium — per-acre/per-AUM rates are caller-declared; clamp to a published catalog band or derive from state.
- F3-80-6 — Low — an empty caller `parcelId` prevents the generated `GRAZING-${leaseId}` fallback; normalize empty strings before `createLeaseAgreement`.
