# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/20-pure-tenant-farmer.md`.

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365. Evidence: `source-verified` and
`local-static-check`; no `runtime-probed` claims.

Severity: **Critical** core-loop blocker / state corruption / money mint;
**High** advertised capability dead / materially misleading / economically
exploitable; **Medium** partial mechanic / hidden state / friction;
**Low** local schema/doc/helper drift.

---

## PTF-01 — Critical — Terminated lease keeps plantable possession (money mint)

**Evidence:** `source-verified`.

- `terminate_lease` (`src/farmbench/tools/registry/leases.ts:2361`) sets
  `terminated: true`, clears notice keys and removes `scheduled` items with
  `productId === leaseId`, but never removes the leased `land.parcels` entry or
  the associated `fields` entry.
- `renewLeasesOnNoticeDay` (`src/farmbench/engine/lease-engine.ts:1615`) does
  the same in its non-renewal branch.
- No crop or scheduler path checks lease status: `plant_field`,
  `irrigate_field`, `harvest_field`, `activate_work_order` and the agronomy
  tick (`agronomy.ts:1360`) operate on any `state.fields` entry.
- `hasActiveLandTenure` (`src/farmbench/engine/land-enterprises.ts:207`) even
  documents the leak: "`terminate_lease` leaves the parcel and field behind".
  It only blocks land-enterprise rent, not crop production.
- Impact: `create_lease` → `terminate_lease` on day 2 → plant and harvest the
  field rent-free for the rest of the year, and the field persists into later
  years (no rent, no lease, full yield). This is a money mint and state
  corruption.

**Proposed fix:** make a terminated lease release its possession in the engine,
in one helper called from both `terminate_lease` and the non-renewal branch of
`renewLeasesOnNoticeDay` (e.g. `releaseLeasePossession(state, leaseId, clock)`):
remove the matching leased `land.parcels` row and the field(s) whose
`parcelId`/`pastureFieldId` belong to the lease (refuse/refund if there is a
standing crop, active work order, perennial block, or bound infrastructure, or
mark the field `leaseTerminated` and block work orders); alternatively add an
active-lease gate in `plant_field`/`irrigate_field`/`harvest_field` and the
agronomy system that refuses when the field's parcel has no live agreement.
Also add an invariant that every `leased` parcel/field maps to an active
(non-terminated) agreement.

**Regression scenarios**
- *Positive:* create a lease, plant, terminate it → field/parcel removed (or
  crop ops refused), no agronomy growth on that field, no rent posted.
- *Negative:* an active non-terminated lease still allows planting, harvest and
  the normal agronomy tick.

---

## PTF-02 — High — Mid-season lease skips day-1 installment; wall reports it overdue

**Evidence:** `source-verified` + `local-static-check`.

- `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:393`)
  only collects rent when `clock.day === 1 || clock.day === 215`. A lease added
  on any later M/A/E day (`create_lease` `leases.ts:541`, `lease_pasture`
  `leases.ts:1646`, `bid_on_land_auction` rent branch `land-auctions.ts:327`)
  never pays that year's day-1 installment.
- `upcomingObligationItems` (`obligations-night.ts:66`) decides "overdue" by
  looking for `settlement:lease-rent:<id>:<year>:<day>` / uncovered once-keys;
  the missing day-1 installment therefore appears **overdue** on
  `get_upcoming_obligations` and `observation.cashFlow`, yet no public tool can
  pay it.
- Impact: an agent can lease every parcel on day 2 and pay 50% of the year-0
  rent; and the observable payable wall is materially wrong. The auction path
  additionally posts its own first installment (`settlement:lease-auction-first:*`)
  that the wall does not recognise, so it shows both installments overdue.

**Proposed fix:** define the installment authority once (e.g.
`leaseInstallmentState(agreement, yearIndex, day)`), and at lease creation:
charge/pro-rate the already-due installment (or explicitly mark it waived), and
record the paid/marker key. Then make `upcomingObligationItems` use the same
authority (including the auction-first key). Simplest: in `create_lease` /
`lease_pasture` / rent-auction handlers, if `clock.day > 1` and the lease's
first installment day already passed, post it now (once-keyed) or waive it and
mark the once-key; keep `leaseRentNight` and the payable wall aligned.

**Regression scenarios**
- *Positive:* `create_lease` on day 2 in a fixed-seed run; day-215 installment
  equals the policy amount, the wall shows no phantom overdue item, and NAV
  liability equals what is still owed.
- *Negative:* `create_lease` on day 1 still charges both installments on day 1
  and day 215 exactly once (replayed Night idempotent).

---

## PTF-03 — High — `decide_rent_renegotiation` unreachable from provider schema

**Evidence:** `source-verified` + `local-static-check`.

- `decide_rent_renegotiation` (`src/farmbench/tools/registry/land-auctions.ts:924`)
  reads `requestId`/`id` and `decision`/`answer`, and rejects when either is
  missing.
- It has no declared `inputSchema`, so `fallbackInputSchema` narrows its
  provider-visible schema to `action|verb|dry_run` (local-static-check), and the
  per-domain `validationInputSchema` does not contain `decision`/`answer`
  either (local-static-check: `{requestId, decision}` is rejected with `must
  NOT have additional properties`).
- `request_rent_renegotiation` returns `enablingTool: 'decide_rent_renegotiation'`
  — a dead pointer.
- Impact: the entire rent renegotiation sub-loop cannot be completed by an
  agent; the lease exit/renegotiation path is advertised but broken.

**Proposed fix:** add handler-read keys to
`src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME` or
`AUDITED_TOOL_ARG_KEYS['decide_rent_renegotiation']`:
`requestId`, `decision`, `answer`, `managerId`, `manager_id`) or declare an
explicit `inputSchema` on the tool definition with `requestId`/`decision`
required alternatives.

**Regression scenarios**
- *Positive:* request a renegotiation, then `decide_rent_renegotiation` with
  `requestId`+`decision:'accept'` returns `OK`, updates both installments and
  the parcel rent.
- *Negative:* an unknown or already-decided `requestId` returns a specific
  rejection without mutating state.

---

## PTF-04 — Medium — `create_lease` provider schema omits `structure`

**Evidence:** `source-verified` + `local-static-check`.

- `create_lease` reads `structure: fixed|flex|crop_share` (`leases.ts:616`),
  but its provider-visible `inputSchema` (from `exportToolSchemas`) has 402
  properties and no `structure`, while the validation schema accepts it
  (local-static-check).
- A provider following the exported schema can only ever create fixed leases;
  flex and crop-share lease acquisition is undiscoverable.

**Proposed fix:** add `structure` to the create_lease recorded arg keys (or the
description) so `fallbackInputSchema` exposes it with the allowed enum.

**Regression scenarios**
- *Positive:* provider-facing schema shows `structure`; `create_lease` with
  `structure:'crop_share'` returns a crop-share agreement.
- *Negative:* an invalid `structure:'bogus'` returns `VALIDATION_ERROR`.

---

## PTF-05 — Medium — `lease_pasture` provider schema omits `fieldId`/`parcelId`

**Evidence:** `source-verified` + `local-static-check`.

- `lease_pasture` reads `fieldId` for the bound-field capacity branch
  (`leases.ts:1670`) and `parcelId` for the parcel fallback (`leases.ts:1798`),
  but the exported schema omits them while validation accepts them.
- The bound-field capacity check, `validatePastureAssignment`, and reuse of an
  existing field are undocumented and unreachable to a schema-following agent.

**Proposed fix:** expose `fieldId`/`field_id` and `parcelId`/`parcel_id` in the
lease_pasture schema/description.

**Regression scenarios**
- *Positive:* a grazing lease bound to field `F-001` records `pastureFieldId`
  and enforces `CAPACITY_EXCEEDED` above the field's acres.
- *Negative:* unbound grazing lease still materialises its own field.

---

## PTF-06 — Medium — Day-185 renewal rewrites the current term's day-215 installment

**Evidence:** `source-verified`.

- `renewLeasesOnNoticeDay` (`lease-engine.ts:1615`) calls
  `withLeaseAnnualRent` (which re-splits `installments`) on the **active**
  agreement at day 185.
- The day-215 installment of the expiring term is then collected at the new
  (renewal) rent in `leaseRentNight` (`obligations-night.ts:408`), including a
  +5% missed-notice uplift (or a landlord-standing discount). The total paid for
  the contract year therefore no longer matches its `annualRentCents` at
  signing.

**Proposed fix:** keep `nextTerm` terms separate from the current term's
installments (apply the new rent starting the following day-1) or leave the
current `installments` untouched at renewal and re-derive them on year rollover.

**Regression scenarios**
- *Positive:* on day 185 the lease renews at new rent but day 215 still bills
  the signed term's second installment; next day-1 bills the renewal rent.
- *Negative:* a missed notice still adds the +5% from the next term onward and
  records the renewal notice.

---

## PTF-07 — Medium — `farmAcreageForAid` double-counts pasture acres

**Evidence:** `source-verified`.

- `farmAcreageForAid` (`src/farmbench/engine/disaster-aid.ts:158`) returns
  `sum(field.acres + field.pastureAcres)`.
- `lease_pasture` materialises fields with `pastureAcres = acres`
  (`leases.ts:1797/1850`), so a grazing field contributes `2 * acres`.
- `file_acreage_report` (`finance.ts:2020`) uses this as the max `filedAcres`,
  so a grazing tenant can over-file acreage (and the disaster-aid cap is
  similarly inflated).

**Proposed fix:** compute eligible acres as `Math.max(acres, pastureAcres)` (or
ensure `pastureAcres` is a subset of `acres`), and add a regression test.

**Regression scenarios**
- *Positive:* a 40-ac grazing field allows filing at most 40 ac; filing 80 ac
  returns `INVALID_ACRES`.
- *Negative:* a mixed crop field (40 ac + 10 ac pasture subset) still reports
  its true total.

---

## PTF-08 — Medium — Leased field drops `parcelFeatures`, water observation diverges from the order gate

**Evidence:** `source-verified`.

- `buildStartingState` sets `parcelFeatures: [...lease.features]`
  (`scenario.ts:708`), but `create_lease` (`leases.ts:662`) and
  `bid_on_land_auction` field creation do not copy parcel features (no
  `withFieldSetbacks` either).
- The irrigation order gate resolves features from the catalog
  (`field-work-irrigation-gates.ts:59`), so watering `irrigated_120` succeeds;
  but `observe-alerts.ts:4224`, `water-operations.ts:701` (`servicePivot`) and
  observation readouts use `field.parcelFeatures` and report
  `NO_WATER_RIGHT` / `NO_IRRIGATION_SYSTEM`.

**Proposed fix:** in `create_lease` / `bid_on_land_auction` / `lease_pasture`,
copy catalog `features` onto the field and apply
`withFieldSetbacks(field, fieldSetbackDistancesFromFeatures(features))`.

**Regression scenarios**
- *Positive:* lease `irrigated_120`; observation reports a water right and
  `servicePivot` works without a separate purchase.
- *Negative:* lease `hill_quarter_160` (no pivot feature); observation still
  reports `NO_WATER_RIGHT` and requires `buy_water_right`.

---

## PTF-09 — Low — Exported schema vs validation-schema drift

**Evidence:** `source-verified` + `local-static-check`.

- Generated tools get a narrow provider `inputSchema`
  (`fallbackInputSchema`, `registry.ts:440`) and a domain-wide
  `validationInputSchema` (`validationSchemaFor(domain, true)`; ~2005 keys).
- Consequence: validation accepts arguments the provider schema never lists
  (e.g. `structure`/`landlordId` on `create_lease`, `fieldId` on
  `lease_pasture`) and rejects documented-but-unrecorded handler args in some
  cases. The "closed schema" claim is weakened and agent discoverability
  suffers.

**Proposed fix:** generate both surfaces from the same recorded handler arg
surface; add handler-read keys to `TOOL_ARG_KEYS_BY_NAME` where missing.

**Regression scenarios**
- *Positive:* `exportToolSchemas` includes every argument that
  `handlerArgSurfaceFor(name, {strict:true})` accepts.
- *Negative:* an argument accepted by the provider schema is accepted by
  `validateToolArgs` and never appears in `ignoredArgs` unless genuinely unused.

---

## PTF-10 — Low — Zero-rent lease trips `assertLeaseRentObligations`

**Evidence:** `source-verified`.

- `createLeaseAgreement` (`lease-engine.ts:236`) allows `annualRentCents === 0`
  and `splitLeaseRent(0)` returns `[0,0]`.
- `assertLeaseRentObligations` (`state/invariants.ts:1631`) requires active
  fixed/grazing installments to be `> 0`, so a zero-rent engine/API lease would
  throw on the next invariant sweep.
- Public tools cannot currently reach it (catalog/auction/pasture enforce
  positive rent), so it is a boundary-consistency defect only.

**Proposed fix:** reject `annualRentCents <= 0` in `createLeaseAgreement` for
fixed/grazing (or permit zero in the invariant when a contract marks it free).

**Regression scenarios**
- *Positive:* `createLeaseAgreement({annualRentCents: 0})` returns a
  validation error instead of poisoning state.
- *Negative:* positive even rent still splits into equal installments.

---

## PTF-11 — Low — Opening lease per-acre field disagrees with charged rent

**Evidence:** `source-verified`.

- `buildStartingState` computes `annualRentCents = round(22500 * 40 * 0.12) =
  108000` but passes `annualRentCentsPerAcre: 22500`
  (`scenario.ts:543-556`). `get_lease_status` returns both fields, which do not
  reconcile (22500 × 40 ≠ 108000).
- Economic-context impact: the catalogue lease rate is $225/ac; the opening
  charges $27/ac. Any reference profitability therefore overstates a new
  tenant's lease cost.

**Proposed fix:** set `annualRentCentsPerAcre` to the effective
`annualRentCents / acres` (or document the factor as an opening-only discount
and expose it), so readouts and economic models reconcile.

**Regression scenarios**
- *Positive:* opening lease readout satisfies
  `annualRentCents === annualRentCentsPerAcre * acres`.
- *Negative:* a lease created through `create_lease` still uses the full
  catalog/reserve per-acre rate.

---

# Implementation status (2026-12-31)

All eleven findings in this report are **Implemented and verified**.
Verification was narrow: targeted `bun test` files, `bunx biome check` on every
touched file, and `lat check`. No full-suite, build, or golden regeneration was
run. Several lease mechanics had already been repaired by earlier reports
(termination release, mid-season backfill, renegotiation schema, schema
parity); those were re-verified against the current source and covered by
regression tests rather than re-fixed.

## PTF-01 — Critical — IMPLEMENTED (already resolved, re-verified)

**Files/symbols** — no production change needed in this pass.

- `src/farmbench/tools/registry/leases.ts#terminate_lease` retires the leased
  parcel, the field and every field-bound record (work orders, ponds, protected
  structures, land-enterprise enrolments/cycles, infrastructure assets).
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` records
  `renewalRefusedYearIndex` on a timely refusal (possession runs to term end)
  instead of terminating immediately.
- `src/farmbench/engine/lease-engine.ts#fieldLeaseReleased` gates work-order
  creation (`tools/registry-work-orders.ts`, `registry-work-order-planting.ts`)
  and `assertLand` (`engine/state/invariants.ts`) refuses a leased field with no
  active lease.

**Evidence** — `tests/unit/engine/pure-tenant-farmer-v6.test.ts`
`PTF-01 ... terminate_lease retires the leased parcel and field and leaves the
state valid`: create_lease → terminate_lease removes the field and leased
parcel, the next Night charges no rent, and `assertStateInvariants` passes.

## PTF-02 — High — IMPLEMENTED (already resolved, re-verified)

- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` backfills
  the most recent missed installment for a lease whose `createdDay` is later than
  the installment day, under the same `settlement:lease-rent:<id>:<year>:<dueDay>`
  once key.
- `src/farmbench/tools/registry/land-auctions.ts` rent-lot settlement now books
  the next-year first installment under that shared once key, so the payable wall
  and the Night rent sweep agree.

**Evidence** — `PTF-02 ... create_lease on day 2 backfills the day-1 installment
exactly once`: day-2 Night charges `installments[0]` once, the replay is a no-op,
and day 215 charges `installments[1]` (leveraging `accountBalanceCents`-free
memo-filtered rent debits).

## PTF-03 — High — IMPLEMENTED (already resolved, re-verified)

- `src/farmbench/tools/registry/land-auctions.ts#decide_rent_renegotiation`
  carries an explicit closed `inputSchema` (`requestId`/`request_id`/`id`,
  `decision`/`answer`, `managerId`/`manager_id`) and is listed in
  `src/farmbench/tools/input-schema-fallbacks.ts`.

**Evidence** — `PTF-03 ... request then decide with requestId and decision
applies the quoted rent`: request → decide returns `OK`, `status: 'accepted'`,
the rent and both installments equal the quoted offer; a repeat decision and an
unknown request id are rejected without mutation. The export schema lists
`requestId`/`decision`.

## PTF-04 — Medium — IMPLEMENTED (already resolved, re-verified)

- `src/farmbench/tools/input-schema-fallbacks.ts`: `create_lease` records
  `structure`, `landlordId`, `landlord_id` on the exported surface.

**Evidence** — `PTF-04 ... create_lease exposes structure ...` and
`create_lease honours a crop-share structure end to end` (`structure:
'crop_share'` persists; `structure: 'bogus'` returns `VALIDATION_ERROR`).

## PTF-05 — Medium — IMPLEMENTED (schema already present; boundary policy fixed)

**Files/symbols changed**

- `src/farmbench/tools/input-schema-fallbacks.ts`: added `lease_pasture` arg keys
  (`parcelId`, `parcel_id`) beside the generated table and audited
  `fieldId`/`parcelId` as honoured. This closes a remaining gap: the declared
  `lease_pasture` schema accepted `parcelId`, but the boundary
  ignored-argument policy (`unsupportedToolArgs`) still rejected it with
  "not honoured by tool `lease_pasture`".

**Evidence** — `PTF-04/PTF-05/PTF-09 ... the boundary validator accepts the
documented lease arguments and rejects unknown ones`: `lease_pasture` with
`fieldId` + `parcelId` + `acres` + rate now validates; `create_lease` with a
bogus key is still rejected.

## PTF-06 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/lease-engine.ts`: `LeaseAgreement` gains
  `pendingRenewalAnnualRentCents`; `renewLeasesOnNoticeDay` stores the renewed
  rent instead of rewriting the expiring term's `annualRentCents`/`installments`,
  and no longer bumps `termStartYearIndex` (which additionally suppressed the
  day-215 installment through the Night `termStartYearIndex` guard); new
  `applyPendingLeaseRenewals` rolls the renewed rent into
  `annualRentCents`/`installments` and the parcel rent when the new term opens.
- `src/farmbench/engine/finance/obligations-night.ts`: `leaseRentNight` applies
  pending renewals before billing the new term's day-1 installment;
  `upcomingObligationItems` quotes the renewed split for the renewal year.

**Evidence** — `PTF-06 ... day 215 bills the signed installment and the new rent
starts next day 1`: after the day-185 renewal `annualRentCents` stays `108000`,
`installments` stay `[54000, 54000]`, `pendingRenewalAnnualRentCents` is
`113400`; the day-215 Night charges `54000`; applying the pending renewal on
year-1 day 1 sets `annualRentCents` to `113400` and clears the pending field.

**Intentional behavior change:** a day-185 renewal no longer changes the
expiring term's rent; the renewed rent starts at the next term. Stale tests in
`tests/unit/engine/enh-slice-16b.test.ts`,
`tests/unit/engine/notice-dodging-tenant-farmer.test.ts`,
`tests/unit/engine/agent-readiness-wave-f.test.ts` and
`tests/unit/engine/flex-crop-share-remediation.test.ts` (FC-7) were updated to
the corrected contract.

## PTF-07 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/disaster-aid.ts#farmAcreageForAid` now sums
  `Math.max(acres, pastureAcres)` per field instead of `acres + pastureAcres`,
  so a grazing field counts its acreage once and the acreage-report cap is not
  inflated.

**Evidence** — `PTF-07 ... a grazing field contributes its acreage once ...`:
grazing 40 ac → 40; mixed 40 + 10 pasture → 40; two fields 40 (grazing) + 20 → 60.

## PTF-08 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/tools/registry/leases.ts#create_lease`: the materialized field
  now carries the catalog parcel `features` and the setbacks from
  `fieldSetbackDistancesFromFeatures`/`withFieldSetbacks`.
- `src/farmbench/tools/registry/leases.ts#lease_pasture`: the handler receives
  the invocation context and copies parcel features (bound field or catalog
  parcel) onto a newly materialized grazing field, with the matching setbacks.

**Evidence** — `PTF-08 ... leasing an irrigated parcel exposes the pivot water
service on the field`: leasing `irrigated_120` gives the field
`parcelFeatures: ['irrigation_pivot']`, `distanceToWaterM: 60`, and the
`fieldDecisionProjection` water service reports a live right
(`sourceId !== 'none'`, `annualLimitMl > 0`, no `NO_WATER_RIGHT`).

## PTF-09 — Low — IMPLEMENTED (validated + regression coverage)

The validation schema is generated as an alias-expanded copy of the provider
input schema (`registry.ts#aliasExpandedSchema`), so the two surfaces no longer
drift; handler-read lease arguments were added to the fallback tables. A
regression test asserts that the documented lease arguments validate and that an
undeclared argument is still rejected.

**Evidence** — `PTF-04/PTF-05/PTF-09 ... the boundary validator accepts the
documented lease arguments and rejects unknown ones`.

## PTF-10 — Low — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` rejects a
  non-positive annual rent for `fixed`/`grazing` structures with a
  `ToolInputError` (matches `assertLeaseRentObligations`); flex and crop-share
  may still record a zero base rent because they settle from revenue.

**Evidence** — `PTF-10 ... a zero-rent fixed lease is refused...`: the fixed
zero-rent call throws; the crop-share zero-rent call succeeds. The stale
zero-lease assertion in `tests/unit/engine/agent-readiness-wave-f.test.ts` was
updated to expect the throw.

## PTF-11 — Low — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/tools/registry/leases.ts#get_lease_status`: each lease row now
  publishes the effective `annualRentCentsPerAcre`
  (`annualRentCents / acres`), the resolved `catalogAnnualRentCentsPerAcre` and
  the `rentDiscountFactor` (`effective / catalog`), so the readout reconciles
  and the opening discount is disclosed instead of hidden.

**Evidence** — `PTF-11 ... opening lease exposes an effective per-acre rate and
the catalog discount`: `annualRentCents === annualRentCentsPerAcre * acres`,
catalog rate `22500`, discount factor `0.12`.
