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
