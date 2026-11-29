# Findings and fixes — CRP (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed; no runtime success claimed.

## CR-01 — Enrollment quote uses provisional rate, not calibrated Night rate [Medium]

- **Evidence**: `tools/registry/leases.ts#enroll_crp:1738` returns `annualPaymentCents: (held?.acres ?? 0) * CRP_PAYMENT_CENTS_PER_ACRE` with the provisional `CRP_PAYMENT_CENTS_PER_ACRE = 15_000` (`leases.ts:69`). Night settlement uses `crpAnnualPaymentCents(parcel.acres)` (`transfers-night.ts:380-383`), whose band is 24,500–29,000¢/acre (`calibrated-finance.ts:335-343,363-369,389-395`) and whose cap is `CALIBRATED_PROGRAMS.crp.annualCapCents` (`:303`).
- **Impact**: an agent's season plan sees $150/acre while the calibrated sweep pays roughly $267.50/acre (midpoint); materially misleading economics, not a cash mint.
- **Exact fix**: in `enroll_crp`, compute `annualPaymentCents: crpAnnualPaymentCents(held?.acres ?? 0)` using the same helper as settlement, and echo the cap/band in `data`.
- **Positive regression**: for a conforming owned parcel, the enrollment quote equals the cash posted on the payment day (minus cap truncation).
- **Negative regression**: a breached parcel posts no rental, emits `CRP_BREACH` and a 25,000¢ fine, and is unenrolled.

## CR-02 — No FSA-style acreage/deadline gates on CRP enrollment [Medium]

- **Evidence**: `enroll_crp` (`leases.ts:1640-1747`) gates only on the catalog feature, tenure/lease, `ALREADY_ENROLLED` and stacking conflicts. `FSA_ENROLMENT_DEADLINE_DAY=30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY=137`, `FSA_PAYMENT_DAY=215` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT=5` (`engine/programs.ts:118-123,673-674`) are live only through `fsaEligibility` on the ARC/PLC path (`tools/registry/programs.ts:663-689`) and `postFsaArcPlc` (`programs.ts:1241-1266`). Neither is called by CRP enrollment or `crpRentalNight`.
- **Impact**: CRP is enrollable on any M/A/E day with no acreage report; the prompt's day-30/137/5% requirements are unmet for this entity.
- **Exact fix**: add an `acreageReportTimely`-derived prerequisite to `enroll_crp` and disclose the calibrated CRP payment day at enrollment; or explicitly document CRP as parcel-scoped and exempt, and remove the expectation from the prompt.
- **Positive regression**: an enrollment after the published deadline returns a specific, non-destructive code naming the enabling report tool.
- **Negative regression**: a leased parcel without an active conservation lease remains rejected with `VALIDATION_ERROR`.

## CR-03 — Unknown catalog parcel passes the eligibility feature gate [Medium]

- **Evidence**: `leases.ts:1656-1658` sets `featureGate = catalogParcel === undefined || catalogParcel.features.includes('program_eligible')`. A held parcel with no matching catalog row therefore passes, while `apply_grant` (`programs.ts:267-277`) only lists parcels that positively carry `program_eligible`.
- **Impact**: a held-but-unknown parcel can be enrolled and later paid by `crpRentalNight` (which only needs `state.land.parcels`), contradicting the catalog-authoritative eligibility claim.
- **Exact fix**: treat a missing catalog row as ineligible — `catalogParcel !== undefined && catalogParcel.features.includes('program_eligible')` — and return the existing `PARCEL_NOT_PROGRAM_ELIGIBLE` rejection code.
- **Positive regression**: `crp_ready_strip_35` (catalog `features: ["program_eligible"]`) enrolls; a held unknown parcel is refused without mutating `programsState`.
- **Negative regression**: a catalog parcel lacking the feature stays refused with `rejectionCode: 'PARCEL_NOT_PROGRAM_ELIGIBLE'`.

## CR-04 — CRP read-out is conditional and omits the once-guard [Low]

- **Evidence**: `tools/registry/observe.ts#get_programs:1342-1375` emits a CRP program block only when `crpParcels.length > 0`; it now publishes `paymentDay: crpPaymentDay()` and a `crp_rental` deadline (`:1362-1369`, resolved from the prior audit), but never exposes `programsState.funds['crp_paid:<year>']` nor the catalog eligible parcels that `apply_grant` discloses.
- **Impact**: an agent cannot see payment terms or whether this year's rental already posted before enrolling, and cannot discover eligible parcels from the read tool alone.
- **Exact fix**: always publish a `crp` program entry (with `eligibleParcels` from the catalog/held parcels), add `paidThisYear` from the `crp_paid:<year>` funds marker, and name `enroll_crp` on the `crp_rental` deadline rather than `get_programs`.
- **Positive regression**: after the Night sweep the read-out shows `paidThisYear: true` and the same `paymentDay` the sweep used.
- **Negative regression**: before enrollment the read-out still lists eligible parcels and the due day, with `paidThisYear: false`.

## CR-05 — Stale design note on `crpEnrollmentEffects` [Low]

- **Evidence**: `lat.md/plan-prompts.md:63` (committed-artifact) says the program prompts must flag that `crpEnrollmentEffects` “has no production caller”. Current source calls it at `tools/registry/leases.ts:1739`. `lat.md/information-programs.md:31` correctly describes it as a published advisory helper used by the parcel-scoped path.
- **Impact**: an auditor trusting the design note would report a resolved defect as current.
- **Exact fix**: update `lat.md/plan-prompts.md#Financial, input and certification entities` to name `leases.ts#enroll_crp` as the live caller and keep `allocateExtendedPrograms` advisory.
- **Positive regression**: the note and source agree on the caller set.
- **Negative regression**: no code change is required; this is documentation drift only.

## Now-fixed / resolved (do not re-report)

- `crpEnrollmentEffects` has a production caller (`leases.ts:1739`).
- CRP cash posts at Night under the calibrated band/cap, once per year (`transfers-night.ts:282-429`; invoked `finance-system.ts:137`).
- `postFsaArcPlc` filters `arc_plc:` only (`engine/programs.ts:1222-1225`), so CRP does not route through it.
- `apply_grant` CRP `UNSUPPORTED` routing with `enrollingTool` is intentional, not a dead capability (`programs.ts:266-290`).
- `get_programs` now publishes the CRP payment day for enrolled state (`observe.ts:1362-1369`).

## Non-findings / verified-correct boundaries

The AGI ceiling and payment limit are correctly **not** applied to CRP. `enroll_crp` mutates `programsState.applications` and stamps a lease `conservationRestriction` with a 25,000¢ clawback (`leases.ts:1714-1732`). `crpRentalNight` checks planted-cover breach before posting (`transfers-night.ts:317-320`) and sets the `crp_paid:<year>` marker even when no parcel pays, so a replay cannot double-post (`:420-426`).
