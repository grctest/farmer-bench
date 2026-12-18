# Stage 6 — Pasture terms (per acre or per AUM)

**Stage verdict: Partially functional.** `lease_pasture` enforces mutual
exclusivity of the two pricing bases, clamps AUM to field capacity, binds or
materializes a field, and creates a `grazing` lease whose rent enters the same
installment Night pass. The residual is disclosure: caller `acres` and an unused
per-acre rate are silently overridden on a bound field / per-AUM basis while
`ignoredArgs` stays empty (FCS-L2). Rotation itself belongs to the grazing loop
and is out of scope. No seed was probed.

## Public surface and exact schema

| Tool / action | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `lease_pasture` (`action:'lease_pasture'`) | `leasesToolEntries` order 29.3 | `M/A/E` / `leases` | generated, 404 props incl. `acres`, `animal_unit_months`/`animalUnitMonths`, `rate_cents_per_acre`/`rateCentsPerAcre`, `rate_cents_per_aum`/`rateCentsPerAum`, `field_id`, `leaseId`, `action`, `dry_run` | source-verified (+ `docs/reference/tools/leases-3.json` committed-artifact) |

## Complete trace

- **Registration / availability:** one entry, M/A/E, no prerequisite
  (`registry.ts#availableToolsForState` 1054–1088). Owner-only lease authority is
  *not* applied here (see sibling audit LAND-05, out of persona scope).
- **Handler:** `leases.ts#lease_pasture` (1319–1580):
  - Reads `acres`, `rateCentsPerAcre`, `animalUnitMonths`, `rateCentsPerAum`
    with snake aliases (1321–1326); clamps each rate to the published band via
    `clampLeaseRentPerAcreCents`/`clampGrazingRatePerAumCents` (1330–1345),
    rejecting out-of-band rates with `VALIDATION_ERROR`.
  - Refuses caller acres above a bound field's acres with `CAPACITY_EXCEEDED`
    (1346–1367).
  - Derives `acres` from the bound field when present (1401); if per-AUM, clamps
    AUM with `clampAnimalUnitMonths(rawAum, boundField?.acres ?? quotedAcres)`
    (1381–1399) and raises quoted acres to `AUM × GRAZING_ACRES_PER_AUM` (1396).
  - Prices via `parcel-transfers.ts#grazingLeaseCents` (1423–1434), whose
    `byAcre === byAum` guard enforces exactly one basis
    (`parcel-transfers.ts:231–237`); rejects non-positive rent (1444–1449).
  - Calls `housing.ts#validatePastureAssignment` on a bound field (1452–1472),
    refusing fields already carrying a crop/pond/energy use.
  - Uses `nextLeaseSequenceId(agreements,'PASTURE')` and
    `leaseIdentityConflict` (1473–1497), then creates a `grazing` lease with
    `basis:'per_acre'|'per_aum'`, `animalUnitMonths`, `rateCentsPerAum`,
    `pastureFieldId` (1498–1516).
  - Sets `pastureAcres` and caps `forageKgHa` at
    `PASTURE_FORAGE_CEILING_KG_HA` on the bound field, or materializes a new
    field with fresh loam soil (1517–1548); appends a leased parcel when needed
    (1549–1562). Returns the lease, `fieldId`, `pastureAcres` and `ignoredArgs`
    (1573–1578).
- **Engine mutation:** `lease-engine.ts#createLeaseAgreement` (236–298) with
  `annualRentCents` precomputed; `splitLeaseRent` (306–320) creates the two
  installments; `clampAnimalUnitMonths` (`lease-engine.ts:131–143`) converts AUM
  to acres at `GRAZING_ACRES_PER_AUM = 1` (94).
- **Scheduler / Night caller:** `obligations-night.ts#leaseRentNight` (393–501)
  pays the grazing lease's fixed installments on days 1/215 — grazing is in the
  cash-rent branch of `payableLeaseInstallmentCents` (447–450). No share
  settlement is scheduled for grazing leases.
- **Persisted state / invariants:** agreement `basis`/`animalUnitMonths`/
  `rateCentsPerAum`/`pastureFieldId`, field `pastureAcres`/`forageKgHa`, leased
  parcel; `assertStateInvariants` checks unique lease id, unique active leased
  parcel and unique leased pasture field (1417–1434) and positive installments
  for grazing leases (1453–1477).
- **Observation / alert:** new lease appears in `get_lease_status` with
  `structure:'grazing'`; the bound field's pasture state is visible through
  field/housing reads (out of persona scope beyond term observability).
- **Ledger / NAV:** no cash at creation; rent posts through `leaseRentNight`
  once per installment; NAV's `contractedLeaseRentCents` includes grazing leases
  (`scoring.ts:1525–1531`).
- **Exact source symbols:** `src/farmbench/tools/registry/leases.ts#lease_pasture`;
  `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`;
  `src/farmbench/engine/lease-engine.ts#clampGrazingRatePerAumCents`,
  `#clampAnimalUnitMonths`, `#GRAZING_ACRES_PER_AUM`, `#leaseIdentityConflict`;
  `src/farmbench/engine/housing.ts#validatePastureAssignment`;
  `src/farmbench/engine/housing-grazing.ts#PASTURE_FORAGE_CEILING_KG_HA`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | One entry; per-acre and per-AUM aliases present; required alternatives in `REQUIRED_TOOL_ARGS` | Pass |
| Reachable | M/A/E; bound field or new field; capacity/setback gates explicit | Pass |
| Executed | Handler prices via authoritative `grazingLeaseCents`, binds/materializes field and parcel | Pass |
| Effective | Rent reflects the chosen basis; AUM bounded by field acres; forage capped | Pass |
| Observable / recoverable | `CAPACITY_EXCEEDED`, `VALIDATION_ERROR` (band, both bases), pasture-assignment codes | **Partial (FCS-L2: silent overrides)** |
| Settled / durable | Unique ids, invariant checks, installment Night path, no double charge | Pass |
| Repeatable / economical | Second pasture needs a different field/parcel (identity guard); economics not verifiable | Pass technically |

## Persona-specific notes

- The two bases are genuinely mutually exclusive: supplying both an acre rate
  and an AUM rate makes `grazingLeaseCents` throw before any state write.
- `animalUnitMonths` is capped to field acres (1 acre/AUM), so a caller cannot
  rent more grazing capacity than the bound field carries; but the `acres` echo
  gap (FCS-L2) means the response can look like it accepted a different figure.
- Pasture rent is a cash-rent installment like fixed leases (not a share), so
  it is **not** exempt from `payableLeaseInstallmentCents` — it inherits FCS-H1
  if the lease is created after day 215.
