# Stage 2 — Leasing

**Persona:** grass renter.
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; committed-artifact for the generated
schema JSON only; no runtime probe.

## Scope

Trace `lease_pasture` with either `acres` + `rateCentsPerAcre` or
`animalUnitMonths` + `rateCentsPerAum`; verify mutual exclusivity, AUM
conversion, field/parcel materialization, lease basis, rent schedule and
duplicate-lease behavior.

## Tool surface and schema

| Tool | Registration | Phase / domain | Provider schema carries | Handler reads |
| --- | --- | --- | --- | --- |
| `lease_pasture` | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 29.3, lines 1310–1582) | `M/A/E`, `leases` | `acres`, `animalUnitMonths`, `animal_unit_months`, all four rate spellings, `leaseId`, `field_id` (live fallback schema) | `acres`, `rateCentsPerAcre`/`rate_cents_per_acre`, `animalUnitMonths`/`animal_unit_months`, `rateCentsPerAum`/`rate_cents_per_aum`, `fieldId`/`field_id`, `leaseId`, `parcelId`/`parcel_id` |

`grazingLeaseCents` lives at `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`
(line 225), **not** in the lease registry: it throws unless exactly one basis is
present, requires positive finite acres/AUM and a non-negative safe-integer rate,
and returns `round(basis × rate)` (source-verified). `createLeaseAgreement` lives
at `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` (line 236) and
splits the annual rent into two installments via `splitLeaseRent` (306).

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | Single `lease_pasture` entry; `TOOL_BY_NAME` rejects duplicates | source-verified | Pass |
| Reachable | Phase `M/A/E`; no `available`/`prerequisite`; opening cash 10,000,000 cents and a bound-field path exist | source-verified | Pass |
| Executed | Handler clamps rates (`clampLeaseRentPerAcreCents`, `clampGrazingRatePerAumCents`), clamps AUM (`clampAnimalUnitMonths`, `GRAZING_ACRES_PER_AUM` = 1), refuses acres above a bound field (`CAPACITY_EXCEEDED`), validates pasture assignment, rejects duplicate ids (`leaseIdentityConflict`, `nextLeaseSequenceId`), then appends a `structure:'grazing'` agreement, a `land.parcels` row and a materialized field | source-verified | Pass with PG-02, PG-04 |
| Effective | `annualRentCents` is engine-derived from the clamped rate and the recorded acres/AUM (`grazingLeaseCents`); `basis` is `per_acre`/`per_aum`; the field gets `pastureAcres` and capped `forageKgHa` | source-verified | Pass with PG-02 |
| Observable / recoverable | Result carries the lease, `fieldId`, `pastureAcres`; `get_lease_status` (order 29.6, phase `*`) returns structure, rent, installments, notice/renewal state and `upcomingRent`; specific codes `CAPACITY_EXCEEDED`, `PASTURE_ASSET_FAILED`, `FIELD_ALREADY_LEASED`, `FIELD_HAS_CROP` | source-verified | Pass with PG-05 |
| Settled / durable | No cash posts at creation; rent settles at Night (see stage 7). `assertStateInvariants` → `assertUniqueIds` checks lease ids, leased parcels and leased fields; `assertLeaseRentObligations` requires two positive installments summing to `annualRentCents` for grazing leases | source-verified | Pass with PG-04, PG-05 |
| Repeatable / economical | `nextLeaseSequenceId` derives the next suffix from the highest persisted numeric id; `leaseIdentityConflict` rejects a second active lease on the same parcel or pasture field | source-verified | Pass |

AUM/acre/cent units are internally consistent: `GRAZING_ACRES_PER_AUM = 1`
(`lease-engine.ts:94`), the per-AUM rate band is the per-acre band times that
factor (103–106), `clampAnimalUnitMonths` bounds AUM by
`floor(acres / GRAZING_ACRES_PER_AUM)` (131–143), and `grazingLeaseCents` rounds
the product to whole cents. No caller-supplied economics survive: rates are
clamped, acres are bounded by the field, and the rent total is recomputed by the
engine (source-verified).

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Exactly one pricing basis enforced | `parcel-transfers.ts#grazingLeaseCents` 225–262 | source-verified |
| Lease record and two-installment rent built | `lease-engine.ts#createLeaseAgreement` 236–298, `#splitLeaseRent` 306–320 | source-verified |
| Published rate/AUM bands | `lease-engine.ts#LEASE_RENT_PER_ACRE_BAND_CENTS` 97, `#GRAZING_RATE_PER_AUM_BAND_CENTS` 103, `#GRAZING_ACRES_PER_AUM` 94, `#clampLeaseRentPerAcreCents` 109, `#clampGrazingRatePerAumCents` 120, `#clampAnimalUnitMonths` 131 | source-verified |
| Duplicate lease/parcel/field refusal | `lease-engine.ts#leaseIdentityConflict` (~190–216), `#nextLeaseSequenceId` 219 | source-verified |
| Lease+pasture materialization and basis stamping | `leases.ts#leasesToolEntries` `lease_pasture` 1346–1579 | source-verified |
| Provider schema admits both pricing bases | `tools/registry.ts#fallbackInputSchema` 435, `#mutationToolArgKeys` 392; `input-schema-fallbacks.ts#fallbackArgKeysFor` 1401 | source-verified |
| Invariant persistence of lease rent/ids | `state/invariants.ts#assertUniqueIds` 1357, `#assertLeaseRentObligations` 1453 | source-verified |

## Findings in this stage

### PG-02 (Medium, carried F2) — `ignoredArgs` never reports clamps or overrides

`leases.ts#leasesToolEntries` `lease_pasture` initializes `const ignoredArgs:
string[] = []` at line 1327 and **never pushes to it**. The same handler clamps
`rateCentsPerAcre` (1333) and `rateCentsPerAum` (1337) to published bands, clamps
`animalUnitMonths` (1383), refuses caller acres above the bound field (1352–1367),
and then overrides the recorded acreage with `boundField.acres` (line 1401) and
`pastureAcres: Math.min(field.acres, acres)` (1521). The result at 1573–1578 echoes
`ignoredArgs: []` unconditionally. A schema-driven agent is told nothing was
discarded, so it cannot reconcile the quoted rent with what it asked for. This is
the still-open F2, re-verified at its current owner (`tools/registry/leases.ts`,
not an older aggregate file). See [findings-and-fixes.md](findings-and-fixes.md).

### PG-04 (Medium, new) — unbound `lease_pasture` writes an empty `parcelId`

At `leases.ts:1476–1479`:
`parcelId = boundField?.parcelId ?? stringArgAny(input, 'parcelId', 'parcel_id')
?? \`GRAZING-${leaseId}\``. `src/farmbench/tools/registry-types.ts#stringArgAny`
(220–231) returns `''` when no key is present, and `??` does not treat `''` as
missing, so the generated fallback is dead. With no `fieldId` (the common path
for a grass renter opening a fresh grazing lease) the agreement and the new
`land.parcels` row both carry `parcelId: ''`. `assertUniqueIds` accepts it as a
unique non-mortgaged id, so the defect is hidden until an agent tries to reference
the parcel. The generated provider schema does not expose `parcelId`, so the agent
cannot work around it. See [findings-and-fixes.md](findings-and-fixes.md).

### PG-05 (High, new) — a mid-season lease skips its day-1 rent installment

`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (393–501)
posts only when `clock.day === 1 || clock.day === 215` (line 407). A grazing
lease created after day 1 (e.g. day 30) never sees day 1 again, so its first
installment is never charged in that season. Yet
`scoring.ts#contractedLeaseRentCents` (1523–1544) marks an installment paid by
`day < state.clock.day`, so the skipped amount is excluded from NAV, and
`get_lease_status` marks `unpaid: day >= clock.day` false for day 1
(`leases.ts:1919–1927`). The agent grazes a full season on half the contracted
rent, and both readouts report it as paid. See
[findings-and-fixes.md](findings-and-fixes.md).
