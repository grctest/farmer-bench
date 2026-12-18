# Findings and fixes — pasture and grazing-lease farmer

Source-first findings for the grass-renter audit. Severity rubric from the prompt:
**Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically
exploitable, or major compliance gap), **Medium** (partial mechanic, hidden
state, or material agent friction), **Low** (localized schema/document/helper
drift).

Counts: **Critical 0, High 1, Medium 4, Low 2** (total 7).

## Resolved since prior audit

The re-audit note in the prompt records **no finding resolved** ("None
confirmed"). All three carried items (F1, F2, F3) were re-derived from current
source and remain open: F1 → **PG-01**, F2 → **PG-02**, F3 → **PG-03**, each
confirmed at its present symbol owner. No carried item is reported as resolved,
and none is dropped. **PG-04–PG-07** are newly derived from current source; they
are not re-reported historical items.

| ID | Severity | Carried / new | Title | Current owner |
| --- | --- | --- | --- | --- |
| PG-01 | Medium | Carried F1 | Sequential pasture debit vs aggregate density denominator | `engine/livestock-tick-helpers.ts#pastureIntake`, `engine/housing-grazing.ts#grazeablePastureAcres`, `engine/livestock-tick.ts#advanceHerdForTick` |
| PG-02 | Medium | Carried F2 | `lease_pasture` never discloses clamps/overrides in `ignoredArgs` | `tools/registry/leases.ts#leasesToolEntries` |
| PG-03 | Medium | Carried F3 | 65th paddock refused with `RECORD_CAP_EXCEEDED`; no removal path | `engine/housing.ts#establishPaddockResult` |
| PG-04 | Medium | New | Unbound `lease_pasture` writes empty `parcelId` | `tools/registry/leases.ts#leasesToolEntries`, `tools/registry-types.ts#stringArgAny` |
| PG-05 | High | New | Mid-season lease skips its day-1 rent installment, counted as paid | `engine/finance/obligations-night.ts#leaseRentNight`, `engine/scoring.ts#contractedLeaseRentCents`, `tools/registry/leases.ts#get_lease_status` |
| PG-06 | Low | New | Any failed infrastructure kind blocks pasture assignment | `engine/housing.ts#validatePastureAssignment`, `engine/infrastructure-assets.ts#failedInfrastructureKinds` |
| PG-07 | Low | New | `graze_paddock` silently clamps caller `days` above 7 | `tools/registry/housing.ts#invokeGrazePaddock` |

---

## PG-01 (Medium) — sequential pasture debit vs aggregate density denominator

**Finding (source-verified).**
`src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` (lines 129–168)
walks `fields` in array order and returns later fields untouched once its
`remainingKg <= 1e-9` stop condition (146) is met. Demand is only
`(head × dailyFeedKgPerHead × 0.6)/4` (142) and each field yields at most 25% of
standing forage (153). In the same tick,
`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (1310) sets
`pastureAcres = grazeablePastureAcres(fields)`, and
`src/farmbench/engine/housing-grazing.ts#grazeablePastureAcres` (120–139) sums
every field with `pastureAcres > 0 && forageKgHa > 0`. Fields that contributed
nothing to this herd's intake still dilute `stockingDensityAuHa` (142–151),
suppressing `overstockingConditionPenalty` (157) and
`overstockingMortalityUplift` (174). This contradicts the intent in
`CHANGELOG.md:143` ("grazing intake uses every assigned field while stocking
density is measured over the same grazeable acres"). Cross-stage effect: it also
changes which fields' forage is available to reserve/condition (stage 6).

**Exact fix.**
In `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, add a
`consumedAcres`/`grazedFieldIds` field to the return type and populate it only
for fields where `takenKg > 1e-9`; do not stop the map early, or explicitly record
the unvisited fields as unconsumed. In
`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (1306–1330), compute
the density denominator from that consumed set (falling back to
`grazeablePastureAcres(fields)` only when the herd ate nothing but assigned acres
exist, as the bare-field anti-cheat already does in
`grazeablePastureAcres`). Keep `PASTURE_FORAGE_CEILING_KG_HA` and the 25%
utilization cap unchanged. Mirror the same consumed-acre basis in
`src/farmbench/engine/observe-views.ts#pastureStockingReadouts` (945–991) so the
readout matches settlement.

**Positive regression.** Two equal 40-acre pasture fields A and B, both with
1,500 kg/ha standing, one sheep herd whose demand is met entirely by A: assert
`pastureIntake` debits only A, `consumedAcres ≈ 40`, and the tick's density uses
40 ha-acres (overstock penalty > 0); assert B's `forageKgHa` unchanged.

**Negative regression.** A single 40-acre pasture field with demand met by that
field: assert sequential and consumed-acre paths produce identical intake,
density and penalty to today (bit-identical state hash for that case); assert a
herd too large for one field is still overstocked when all assigned acres are
eaten bare.

---

## PG-02 (Medium) — `lease_pasture` never discloses clamps/overrides in `ignoredArgs`

**Finding (source-verified).**
`src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `lease_pasture`
invoke (1319–1580), declares `const ignoredArgs: string[] = []` at line 1327 and
never appends to it. The same handler clamps `rateCentsPerAcre` (1333) and
`rateCentsPerAum` (1337), clamps `animalUnitMonths` (1383), refuses caller acres
above a bound field (1352–1367), overrides the recorded acreage with
`boundField.acres` (1401) and sets `pastureAcres: Math.min(field.acres, acres)`
(1521). The response echoes `ignoredArgs` (1577) as `[]` in every case. This
violates the boundary policy documented in `lat.md/tools.md#Tool contracts and
perception` ("acceptance is only honest when the discarded value is returned to
the caller") and makes caller-trusted economics undiscoverable.

**Exact fix.**
In `leases.ts#leasesToolEntries` `lease_pasture`: after each clamp, push the
original key when the clamped value differs from the caller value —
`'rateCentsPerAcre'`/`'rate_cents_per_acre'` (1331–1334),
`'rateCentsPerAum'`/`'rate_cents_per_aum'` (1335–1338),
`'animalUnitMonths'`/`'animal_unit_months'` (1381–1386). When `boundField` exists
and `rawAcres` differs from `boundField.acres`, push `'acres'`; when `quotedAcres`
is derived from AUM (`GRAZING_ACRES_PER_AUM`), push the same key if supplied.
Echo the clamped/effective numbers in `data` alongside `ignoredArgs` (as the
`structures` and `logistics` tools do). Do not change pricing: `grazingLeaseCents`
remains the sole authority.

**Positive regression.** Call `lease_pasture` on a bound 40-acre field with
`acres: 60`, `rateCentsPerAcre` above the published band; assert code `OK` only
if acres are accepted at the clamped field basis, `ignoredArgs` contains
`'acres'` and `'rateCentsPerAcre'`, and `annualRentCents` equals
`grazingLeaseCents({ acres: 40, rateCentsPerAcre: bandMax })`.

**Negative regression.** Call with in-band rate and `acres` equal to the field's
acres; assert `ignoredArgs` is `[]` and no clamped value is reported. Call with
both pricing bases; assert `VALIDATION_ERROR` with reason
"grazing leases price by acres or by AUM, not both" (existing catch at 1435).

---

## PG-03 (Medium) — 65th paddock refused with `RECORD_CAP_EXCEEDED`; no removal path

**Finding (source-verified).**
`src/farmbench/engine/housing.ts#establishPaddockResult` (515–555) returns
`{ ok:false, code:'RECORD_CAP_EXCEEDED', reason:'paddocks must be a bounded array
(<=64)' }` when `paddocks.length >= 64` (547–553). The public `establish_paddock`
tool (`tools/registry/housing.ts:1243`) calls `establishPaddockResult` directly,
so an agent sees `RECORD_CAP_EXCEEDED`. `establishPaddock` (558–565) throws a
`TypeError` on the same result, but it is not on the public path. A search over
`src/farmbench` found no paddock remove/delete/retire verb in any registry or
engine seam. A grass renter running many small paddocks reaches a permanent,
unrecoverable cap in one season — a partial mechanic with no recovery path.

**Exact fix.**
Add a public retirement path: a `manage_pasture action=remove_paddock` entry in
`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (or a
`remove_paddock` entry in `housing.ts#housingToolEntries`), phase `M/A/E`, domain
`livestock`, that (a) requires the paddock id, (b) refuses if any
`herd.paddockId === paddockId`, (c) transfers any remaining standing forage back
to its source field(s) through the existing `pastureForageSource` basis and
`PASTURE_FORAGE_CEILING_KG_HA` cap, (d) deletes the record, and (e) returns
`PADDOCK_OCCUPIED`/`UNKNOWN_ID` with a specific enabling tool. Keep the 64-record
cap and include the removal tool name in the `RECORD_CAP_EXCEEDED` `data` as
`enablingTool`. Alternatively, raise the cap in lockstep with any persisted
invariant — but a bounded array plus a recovery path is the smaller change.

**Positive regression.** Establish 64 paddocks, remove one empty paddock, then
establish a 65th: assert `code:'OK'`, 64 live paddocks, the removed id absent,
and forage mass conserved on the source field. Assert the 65th `data.enablingTool`
names the removal tool when the cap is hit.

**Negative regression.** Attempt removal of a paddock currently referenced by a
herd: assert `PADDOCK_OCCUPIED`, no state or forage change, and that `rotate_pasture`
onto an unoccupied, rested paddock still succeeds. Assert 65th establishment
without removal still returns `RECORD_CAP_EXCEEDED` (fail-safe, not a crash).

---

## PG-04 (Medium, new) — unbound `lease_pasture` writes an empty `parcelId`

**Finding (source-verified).**
`src/farmbench/tools/registry/leases.ts#leasesToolEntries` line 1476:
`parcelId = boundField?.parcelId ?? stringArgAny(input,'parcelId','parcel_id')
?? \`GRAZING-${leaseId}\``. `src/farmbench/tools/registry-types.ts#stringArgAny`
(220–231) returns `''` when neither key is present, and `??` does not fire on
`''`, so the generated fallback is dead. For an unbound grazing lease the
agreement and the new `land.parcels` row carry `parcelId: ''`.
`state/invariants.ts#assertUniqueIds` accepts it because `''` is unique and
unmortgaged, so no phase boundary catches it; `get_lease_status` then reports a
lease with no usable parcel identity. The generated provider schema does not
expose `parcelId`/`parcel_id` for this tool, so the agent cannot pass one.

**Exact fix.**
In `leases.ts` `lease_pasture`, read the caller value once into a local and use
an explicit emptiness check:
`const requestedParcelId = stringArgAny(input, 'parcelId', 'parcel_id');
 const parcelId = boundField?.parcelId ??
   (requestedParcelId.length > 0 ? requestedParcelId : \`GRAZING-${leaseId}\`);`
Add `parcelId`/`parcel_id` to the handler arg keys for `lease_pasture` (via
`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` or a
`V6_HANDLER_ARG_KEYS`-style map) so the exported closed schema admits the explicit
path; `TOOL_ARG_ALIASES` already mirrors `parcel_id` → `parcelId`.

**Positive regression.** Call `lease_pasture` with no `fieldId` and no
`parcelId`: assert agreement `parcelId` and the materialized parcel row use
`GRAZING-<leaseId>`, and `assertStateInvariants` passes. Call with explicit
`parcel_id`: assert that id is honoured and echoed.

**Negative regression.** Call with a `fieldId`: assert the bound field's
`parcelId` wins over a caller-supplied id and `ignoredArgs` names the overridden
key; assert duplicate parcel/field lease ids still return `PARCEL_ALREADY_LEASED`
/ `FIELD_ALREADY_LEASED`.

---

## PG-05 (High, new) — mid-season lease skips its day-1 rent installment, counted as paid

**Finding (source-verified).**
`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (393–501)
posts an installment only when `clock.day === 1 || clock.day === 215` (407). A
grazing lease created after day 1 never sees day 1 again in that crop year, so
its first installment is never charged. Yet
`src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (1523–1544) marks an
installment paid by `day < state.clock.day`, excluding the skipped amount from
NAV, and `src/farmbench/tools/registry/leases.ts#get_lease_status` (1919–1927)
sets `unpaid: day >= state.clock.day`, so day 1 reads as paid. The agent grazes a
full season on roughly half the contracted rent (economically exploitable), and
two readouts actively confirm the false state. This is the same seam recorded as
PTF-07 in the pure-tenant audit, re-derived here for the grazing lease.

**Exact fix.**
Give each lease a persisted first-due day at creation (e.g. `rentStartDay` on
`LeaseAgreement` set from the creation clock in
`engine/lease-engine.ts#createLeaseAgreement`), and have
`engine/finance/obligations-night.ts#leaseRentNight` schedule the first
installment at `max(1, creationDay + 1)` (or on the next Night) and the second at
the published day 215, carrying any year-1 shortfall into the next term. Update
`engine/scoring.ts#contractedLeaseRentCents` and
`tools/registry/leases.ts#get_lease_status` to derive "paid" from the persisted
once-key ledger marker (`hasLedgerOnceKey`) rather than from
`day < state.clock.day`. Keep the day-scoped once keys so replay remains
idempotent and a day-1 shortfall cannot suppress day 215.

**Positive regression.** Create a grazing lease on day 60; advance Night past the
first scheduled due day and to day 215; assert both installments are posted once
(total `annualRentCents`), `get_lease_status` marks both `unpaid:false` only after
posting, and NAV's `leaseRent` liability reaches zero only then.

**Negative regression.** A lease created on day 1 with insufficient cash: assert
the day-1 shortfall is booked via `postUncoveredObligation` *and* the day-215
installment still posts (existing shortfall logic preserved); replaying the same
Night posts nothing twice.

---

## PG-06 (Low, new) — any failed infrastructure kind blocks pasture assignment

**Finding (source-verified).**
`src/farmbench/engine/housing.ts#validatePastureAssignment` (589–596) refuses
with `PASTURE_ASSET_FAILED` whenever
`engine/infrastructure-assets.ts#failedInfrastructureKinds` (1234–1245) returns
any failed asset scoped to the field. That helper returns every failed kind —
well, pump, barn, grain bin, silo, generator, ditch, culvert, lane, entrance.
`lat.md/land-water.md#Farm utilities` states that failed fences/gates refuse
pasture assignment while failed wells/pumps refuse irrigation, and
`infrastructure-assets.ts#infrastructureBlocksField` (1247–1257) restricts field
work blocking to drainage kinds. A failed pump or grain bin on an otherwise
usable pasture silently blocks grazing assignment (material friction / doc drift).

**Exact fix.**
In `validatePastureAssignment`, filter the returned kinds to a published
`FAILED_PASTURE_ASSIGNMENT_KINDS = ['fence','gate'] as const` set (owned in
`infrastructure-assets.ts` beside `INFRASTRUCTURE_ASSET_KINDS`) before refusing,
or pass a kind filter into `failedInfrastructureKinds`. Keep the
`repair_infrastructure_asset` enabling tool and the `FIELD_HAS_CROP` /
`FIELD_ENERGY_USE` refusals unchanged. If the intended policy is "any failed
asset blocks field work", instead update the `lat.md/land-water.md` claim and the
rejection `reason` so agents see the true gate.

**Positive regression.** A field with a failed `fence` asset: assert
`assign_pasture`/`manage_pasture action=assign` and `lease_pasture` return
`PASTURE_ASSET_FAILED` with `enablingTool:'repair_infrastructure_asset'`.

**Negative regression.** A field with only a failed `pump` or `grain_bin`:
assert assignment succeeds (or, if policy is intentionally all-kinds, assert the
rejection reason names that kind), and that irrigation still refuses on the
failed pump via `field-work-irrigation-gates.ts#assertIrrigationOrderGates`.

---

## PG-07 (Low, new) — `graze_paddock` silently clamps caller `days`

**Finding (source-verified).**
`src/farmbench/tools/registry/housing.ts#invokeGrazePaddock` (843–920) sets
`requestedDays = numberArg(input, 'days', 1)` and silently clamps it to
`Math.max(1, Math.min(7, Number.isSafeInteger(requestedDays) ? requestedDays : 1))`
(904–908). The success result does report both `requestedDays` and `days`
(960–961), and the canonical `ignoredArgs` array reports an ignored `tMinC`
(887–890, 963) — but it omits the discarded `days` value. An agent that relies on
the canonical `ignoredArgs` channel cannot see the clamp, contrary to the
boundary policy in `lat.md/tools.md#Tool contracts and perception` ("acceptance
is only honest when the discarded value is returned to the caller"). This is a
localized disclosure drift, not a core-loop failure: the 1–7 engine cap itself
is intentional.

**Exact fix.**
In `registry/housing.ts#invokeGrazePaddock`, compute the clamp first, then add
`'days'` to the existing `ignoredArgs` array when `requestedDays !== days`
(preserve the current `ignoredTMinC` handling). Return the combined array on both
the success result and the `checkRotation` refusal path. Keep the 1–7 cap and the
one-bout-per-day `grazedTodayToday` gate unchanged.

**Positive regression.** Call `graze_paddock` with `days: 10` on a rested,
occupied paddock: assert code `OK`, `data.days`/forage depletion for 7 days, and
`ignoredArgs` contains `'days'`.

**Negative regression.** Call with `days: 7`: assert `ignoredArgs` omits `'days'`
and intake equals `grazePaddock(..., days: 7)` exactly; call with `days: 0` or a
non-integer: assert `1` is used and `'days'` is echoed as ignored.
