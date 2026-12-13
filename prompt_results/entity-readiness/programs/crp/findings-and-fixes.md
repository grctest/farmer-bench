# Findings and fixes - CRP (`crp`)

Severity counts: **Critical 0 - High 1 - Medium 4 - Low 4** (9 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## CR-01 - One planting on a CRP parcel records a permanent violation that blocks unrelated programs (High)

- **Location:** `src/farmbench/tools/registry-work-order-planting.ts:847-856`;
  `src/farmbench/engine/compliance.ts#recordViolation` (`:1066-1100`);
  consumed by `src/farmbench/engine/programs.ts#fsaEligibilityForState`
  (`:1055-1058`), `registry/programs.ts:1248-1250` and `:1468-1478`;
  breach comparison in `transfers-night.ts:338-346`.
- **Why it matters:** planting anything on a field whose parcel is enrolled in
  CRP records a `crp_planting` violation, including `cover_mix`, which the
  CRP Night breach check explicitly treats as conforming cover. Violations are
  never cleared or expired, and conservation compliance checks every violation
  regardless of year. A single planting therefore permanently disqualifies the
  farm from ARC/PLC elections and Night payments and from EQIP preapproval - a
  cross-program consequence far larger than the CRP breach itself.
- **Fix:** in the planting handler, record `crp_planting` only for
  non-conforming crops (reuse `CRP_CONFORMING_COVER_CROPS` from
  `transfers-night.ts`), and scope `fsaEligibilityForState`'s compliance check
  to the current crop year (or clear the violation when the CRP breach
  settles in `crpRentalNight`).
- **Positive regression:** planting `cover_mix` on a CRP parcel records no
  `crp_planting` violation and leaves ARC eligibility unchanged.
- **Negative regression:** planting corn on a CRP parcel still records the
  violation, withholds the rental, fines 25,000c and unenrolls - and the
  resulting ineligibility is limited to the documented window.

---

## CR-02 - The multi-year contract term is never persisted and unenrolling is free (Medium)

- **Location:** `enroll_crp` (`leases.ts:2234-2274`); `unenroll_crp`
  (`leases.ts:2277-2330`); readout `observe.ts:1386-1390`;
  `lat.md/information-programs.md:39`.
- **Why it matters:** `get_programs` advertises a 10-15-year contract, but no
  start/end day, contract id or expiry is stored, and `unenroll_crp` removes the
  enrollment with no clawback or penalty. The commitment is metadata only, so
  an agent can collect a year's rental and exit for free.
- **Fix:** persist `crp_contract:<parcelId>:<startYear>:<endYear>` (or a typed
  record) at enrollment, expose the enrolled term and expiry in
  `get_programs`, and have `unenroll_crp` apply an early-termination recovery
  when the term has not elapsed.
- **Positive regression:** after enrollment the readout shows a concrete term
  and expiry, and the parcel keeps paying through it.
- **Negative regression:** unenrolling in year 1 of a 10-year contract returns a
  specific early-termination code and recovers the appropriate amount.

---

## CR-03 - `enrollmentEffects` reports rent relief and standing loss that are never applied (Medium)

- **Location:** `enroll_crp` (`leases.ts:2266-2273`);
  `programs.ts#crpEnrollmentEffects` (`:728-758`);
  `obligations-night.ts#leaseRentNight` (`:353+`).
- **Why it matters:** the response reports `rentObligationAcres` excluding CRP
  acres when a lease exists and `landlordStandingDelta: -1` for a leased parcel
  without consent, but lease rent installments are unchanged and no reputation
  change is posted. An agent that plans around the reported relief is misled.
- **Fix:** either apply the effects in `enroll_crp` (reduce the lease's rent
  obligation for CRP acres when the landlord consents, post the standing hit
  otherwise) or rename/label the object as an advisory projection that is not
  applied, and add an `applied: false` field.
- **Positive regression:** with landlord consent, the next lease installment is
  reduced by the CRP acre share.
- **Negative regression:** without consent, enrollment leaves rent unchanged
  and posts the documented standing hit exactly once.

---

## CR-04 - CRP stacking conflicts are farm-wide although CRP is parcel-scoped (Medium)

- **Location:** `programs.ts#programStackingConflict` (`:78-105`);
  `enroll_crp` (`leases.ts:2215-2233`); `apply_grant` ARC branch
  (`registry/programs.ts:1275-1288`).
- **Why it matters:** `crp:arc`, `crp:plc` and `crp:eqip` are conflicts, so a
  single CRP parcel blocks an ARC/PLC election or an EQIP claim on the whole
  farm, and any existing election blocks CRP. In practice the standard farm's
  ARC/PLC election makes CRP unreachable unless the agent abstains, which is a
  material planning constraint that no readout states.
- **Fix:** scope stacking conflicts to parcels/base-acre crops (compare the
  parcel or crop affected) instead of the whole application list, or document
  the exclusivity in `enroll_crp` and `get_programs`.
- **Positive regression:** an ARC election on corn no longer blocks CRP on an
  unrelated parcel.
- **Negative regression:** CRP and a new EQIP claim on the same parcel still
  conflict with `PROGRAM_CONFLICT`.

---

## CR-05 - CRP observation is post-enrolment only and names the wrong next tools (Medium)

- **Location:** `observe.ts:1371-1403`; `observe-views.ts:1252-1261`;
  `observe-alerts.ts:935-937`.
- **Why it matters:** `get_programs` exposes CRP only after enrolment and omits
  enrolled acres, per-parcel annual payment and held-parcel eligibility;
  `programHints` and the rental alert name `enroll_crp` even when the agent is
  already enrolled; no readout mentions `unenroll_crp`. The agent cannot see
  what it will be paid or how to leave before it enrolls.
- **Fix:** add eligible held parcels, enrolled acres and the per-parcel annual
  payment to the CRP readout, point the rental deadline at `get_programs` (or a
  settlement readout), and surface `unenroll_crp` with its consequences.
- **Positive regression:** before enrollment the readout lists
  `crp_ready_strip_35` as eligible once held, with its expected payment.
- **Negative regression:** after enrollment the deadline no longer recommends
  `enroll_crp`.

---

## CR-06 - The yearly marker is written even when nothing is paid, so late enrollment silently forfeits the year (Low)

- **Location:** `transfers-night.ts:361-362`, `:371-381`, `:423-425`,
  `:468-472`.
- **Why it matters:** the `crp_paid:<year>` marker is set on the sweep day even
  with zero enrolled parcels. A parcel enrolled later that year gets no payment
  and no notice; missing parcels, leased parcels without an active restriction
  lease and zero-amount parcels are skipped silently too.
- **Fix:** set the marker only when at least one parcel was considered, and emit
  a `CRP_SWEEP_SKIPPED` / `CRP_NOT_PAID` notice with a reason for each skipped
  parcel; include the next payment day in the enrollment response.
- **Positive regression:** enrolling before the sweep pays on the sweep day.
- **Negative regression:** enrolling after the sweep reports "next payment day"
  instead of silence.

---

## CR-07 - `enroll_crp` provider schema omits `leaseId` (Low)

- **Location:** `leases.ts:2139-2274`; generated keys in
  `src/farmbench/tools/input-schema-fallbacks.json` for `enroll_crp`.
- **Why it matters:** the description states a leased parcel needs an active
  `leaseId`, and the handler reads `leaseId`/`lease_id`, but the provider-facing
  schema does not declare either. The dispatcher still accepts the key because
  the domain validation schema is the global key set, so the tool works if the
  agent guesses it - a parity gap, currently unreachable because no catalog
  parcel is both `program_eligible` and leased.
- **Fix:** add `leaseId`/`lease_id` to the generated argument keys for
  `enroll_crp` (or give the tool a hand-written schema).
- **Positive regression:** `exportToolSchemas()` shows `leaseId` for
  `enroll_crp`.
- **Negative regression:** a leased parcel without `leaseId` still returns the
  documented validation reason.

---

## CR-08 - Dead CRP helpers (Low)

- **Location:** `calibrated-finance.ts#crpContractYears` (`:404-412`);
  `programs.ts#crpCatalogParcelEligible` (`:275-279`).
- **Why it matters:** neither has a caller; the term midpoint and the
  program-eligible predicate are re-implemented inline in `get_programs` and
  `enroll_crp`. Two authorities for the same concept invite drift.
- **Fix:** use the helpers at their call sites or delete them.
- **Positive regression:** a source search finds one authority for each.
- **Negative regression:** n/a (refactor).

---

## CR-09 - CRP rental is neither sequestered nor prorated (Low)

- **Location:** `transfers-night.ts:423-448` versus `programs.ts:1667-1669`.
- **Why it matters:** ARC/PLC payments are netted by the calibrated 5.7%
  sequestration, while the CRP rental is posted gross, and a parcel enrolled the day before the sweep receives a full year's rent. Both are economically
  favourable and undocumented, so a reader cannot tell intention from omission.
- **Fix:** document the choice, or apply the same sequestration helper and a
  day-based proration.
- **Positive regression:** a mid-year enrollment pays a prorated rental.
- **Negative regression:** a full-year enrollment pays the full capped amount
  net of sequestration as documented.
