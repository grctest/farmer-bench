# 06 — Pasture terms

**Question:** does `lease_pasture` price per acre **or** per AUM (mutually exclusive), convert AUM to acres, bind/materialize a field, record the lease basis, and settle rent later?

**Evidence class:** source-verified only. Runtime not probed.

## Tool traced

| Tool | Domain / action | Phase | Required alternatives | Schema | Evidence |
|---|---|---|---|---|---|
| `lease_pasture` | leases / lease_pasture | `M/A/E` | `acres`\|`animalUnitMonths`\|`animal_unit_months` AND `rateCentsPerAcre`\|`rate_cents_per_acre`\|`rateCentsPerAum`\|`rate_cents_per_aum` | generated fallback | source-verified |

## Trace

### `lease_pasture` — `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 29.3)

- **Rate clamping:** `clampLeaseRentPerAcreCents`, `clampGrazingRatePerAumCents` bound caller rates to the published Story County band; an out-of-band or non-positive rate falls into `VALIDATION_ERROR` via the try/catch.
- **Basis detection:** `perAum = rawAum > 0 && rawRateAum > 0`. `quotedAcres` from `acres`, else bound field acres, else `rawAum × GRAZING_ACRES_PER_AUM` (=1). `clampAnimalUnitMonths(rawAum, acres)` bounds AUM to `floor(acres/1)`.
- **Bound field:** `fieldId`/`field_id` looked up in `state.fields`; `rawAcres > boundField.acres` → `CAPACITY_EXCEEDED`; `validatePastureAssignment` (`housing.ts`) rejects failed infrastructure (`PASTURE_ASSET_FAILED` + `repair_infrastructure_asset`), a crop stand (`FIELD_HAS_CROP`) or energy use (`FIELD_ENERGY_USE`), and over-capacity.
- **Pricing:** `grazingLeaseCents` (`parcel-transfers.ts`) enforces exactly one basis (`byAcre === byAum` throws), then per-acre `round(acres × rate)` or per-AUM `round(aum × rateCentsPerAum)`.
- **Identity/duplicate:** `leaseId` caller-supplied or `nextLeaseSequenceId(agreements,'PASTURE')`; `leaseIdentityConflict` against `leaseId`, `parcelId`, and `fieldId` (returns `DUPLICATE_LEASE_ID`, `PARCEL_ALREADY_LEASED`, `FIELD_ALREADY_LEASED`).
- **Materialization:** `createLeaseAgreement({structure:'grazing', basis: perAum?'per_aum':'per_acre', animalUnitMonths, rateCentsPerAum, pastureFieldId, parcelId, source:'negotiated'})`; updates or creates the field with `pastureAcres` and `forageKgHa` (capped at `PASTURE_FORAGE_CEILING_KG_HA`); creates a `leased` parcel if missing.
- **Known defects:** FL-6 (silently discards/supersedes caller `acres`, AUM and rate with empty `ignoredArgs`); FL-1 (a pasture lease created after day 215 never collects that year's grazing rent).
- **Later rent:** structure `grazing` is **not** excluded by `payableLeaseInstallmentCents`, so `leaseRentNight` posts day 1 and day 215 installments exactly like a fixed lease.

### Rotary/grazing loop boundary

Rotation, paddock assignment and stocking pressure remain in `housing-grazing.ts`/`livestock-systems.md`; `lease_pasture` only creates the contract and field materialization. No rotation logic is part of this tool.

## Evidence matrix

| Required property | Observed | Source symbol | Class |
|---|---|---|---|
| Per-acre pricing | `grazingLeaseCents` returns `round(acres × rate)` | `parcel-transfers.ts#grazingLeaseCents` | source-verified |
| Per-AUM pricing | returns `round(aum × ratePerAum)` | same | source-verified |
| Mutual exclusivity | `byAcre === byAum` throws; handler maps to `VALIDATION_ERROR` | same + handler | source-verified |
| AUM→acre conversion | `GRAZING_ACRES_PER_AUM = 1`; `clampAnimalUnitMonths` | `lease-engine.ts#GRAZING_ACRES_PER_AUM` | source-verified |
| Field binding/materialization | bound field gains `pastureAcres`/`forageKgHa`; otherwise new field/parcel | handler | source-verified |
| Lease basis persisted | `basis: 'per_aum' \| 'per_acre'` + `animalUnitMonths` + `rateCentsPerAum` | `LeaseAgreement` | source-verified |
| Later rent settlement | `leaseRentNight` pays day 1/215 for grazing lease | `obligations-night.ts` | source-verified |
| Discarded caller values echoed | **No** (FL-6) | handler | source-verified |

## Stage result

- **Exposed:** yes; required-alternative schema forces either acres or AUM plus one rate.
- **Reachable:** yes `M/A/E`; `validatePastureAssignment` gates field quality.
- **Executed:** yes; the pasture field/parcel writes persist.
- **Effective:** grazing rent runs through the same installment path as fixed lease.
- **Observable:** `get_lease_status` shows `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`, installments.
- **Outcome: functional** for the term mechanics (with Low FL-6 and the FL-1 day-creation hole).

