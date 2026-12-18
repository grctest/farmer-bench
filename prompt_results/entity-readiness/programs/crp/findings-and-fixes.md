# Findings and fixes: CRP (`crp`)

Evidence: **source-verified** static re-derivation of the current tree. No runtime probe, no test command, no live provider. Prior-folder text is **historical** only.

## Severity register

| ID | Severity | Status | Title | Stages |
|---|---|---|---|---|
| CRP-01 | **High** | Open (re-derived current) | Breach detection ignores harvested/failed cash crops and the persisted `crp_planting` violation | 5, 8 |
| CRP-02 | Medium | Open (re-derived current) | Enrollment never applies the published CRP signup window | 2 |
| CRP-03 | Medium | Open (re-derived current) | Acreage gate not crop/parcel-scoped; 5% spot tolerance inert on CRP | 3 |
| CRP-04 | Medium | Open (re-derived current) | 10–15 year commitment is metadata; enrollment is an indefinite annuity | 1, 8 |
| CRP-05 | Medium | Open (re-derived current) | Pre-enrollment timing/eligibility undisclosed; late enrollment silently forfeits the year | 3, 5, 7 |
| CRP-06 | Low | Open (re-derived current) | Once-guard/payment readout gaps and read-tool deadline hint | 5, 7 |
| CRP-07 | Low | Open (re-derived current) | Orphan eligibility helper and dead provisional rate constant | 1, 2, 6 |
| CRP-08 | Low | Open (re-derived current) | `enroll_crp` provider schema omits advertised `leaseId` | 2 |
| CRP-09 | Low | Open (re-derived current) | Stale "blocks planting" description and enrolled-parcel hint | 2, 5, 7 |

Counts: Critical 0 · High 1 · Medium 4 · Low 4.

---

## CRP-01 — High — Breach detection can be evaded by harvesting before the sweep

**Evidence.** `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight:338-346` decides breach only from `field.cropStand`: it requires a stand to exist and be non-`failed`, then checks membership in `CRP_CONFORMING_COVER_CROPS = {cover_mix}`. Grain harvest removes the stand (`engine/crop-completion-harvest.ts:453`; realism zone harvest `engine/crop-zones.ts:1476`), and a failed stand is explicitly excluded (`transfers-night.ts:343`). Planting on an enrolled parcel does record a `crp_planting` violation (`tools/registry-work-order-planting.ts:901-909`, priced 25,000c in `engine/compliance.ts:828`), but `crpRentalNight` never reads that violation; the only price on it is a 10% nightly inspection lottery (`engine/finance/compliance-night.ts#inspectionLotteryNight:36-61`). Net: an agent can plant and harvest a cash crop on the enrolled parcel before day 275 (or 200) and still collect the ~936,250c rental, facing at most a probabilistic 25,000c fine. This is an economically exploitable compliance gap and contradicts `lat.md/information-programs.md:79` ("any enrolled parcel whose cover was cash-cropped is withheld, fined 25,000 cents ... and unenrolled").

**Exact fix.** In `engine/finance/transfers-night.ts#crpRentalNight`, replace/augment `crpCoverCashCropBreached(state, parcelId)` with a state-derived predicate that also returns true when the parcel-year has a persisted `crp_planting` violation (`state.extendedSystems.compliance.violations` filtered by `fieldId` on that parcel and current `yearIndex`) or a current-year cash-crop harvest record for a field on the parcel (`state.harvestLog` / field history), in addition to a live non-conforming stand. Keep the conforming `cover_mix` exemption. Withhold, fine/clawback and unenroll through the existing once-keyed path (`transfers-night.ts:380-419`) and mark the violation `inspected`/settled so the inspection lottery cannot double-fine the same breach (add a `settlement:crp-breach` marker check).

- **Positive regression:** enroll `crp_ready_strip_35`, plant and harvest a cash crop before day 275, run the sweep → rental withheld, one 25,000c fine (or lease clawback), parcel unenrolled, one `CRP_BREACH` notice.
- **Negative regression:** parcel left fallow or standing in conforming `cover_mix` → full capped rental posts once and no breach notice.

---

## CRP-02 — Medium — Published CRP signup window is never enforced

**Evidence.** `engine/programs.ts#crpEnrollmentGateCode:722-752` defines `PARCEL_NOT_PROGRAM_ELIGIBLE`, `MISSING_ACREAGE_REPORT`, `ACREAGE_REPORT_LATE`, `SIGNUP_WINDOW_CLOSED` and `CrpEnrollmentGateInput`, but `tools/registry/leases.ts#enroll_crp:2249-2254` calls `crpEnrollmentEffects(...)` with only four positional arguments and no `gates`, so its `gateCode` is unconditionally `'OK'` (`programs.ts:767`). The handler re-implements only the catalog-feature and timely-acreage checks (`leases.ts:2143-2188`) and never calls `programSignupOpen(state.clock.day)` (`programs.ts:286-288`; window days 259–345 at `calibrated-finance.ts:286-295`). `SIGNUP_WINDOW_CLOSED` is not a registered tool result code (`tools/tool-codes.ts`). A parcel can be enrolled on any M/A/E day.

**Exact fix.** In `leases.ts#enroll_crp`, build `CrpEnrollmentGateInput` from `crpCatalogParcelEligible(catalogParcel)`, a parcel/crop-scoped timely acreage report (see CRP-03), and `programSignupOpen(state.clock.day)`; call `crpEnrollmentGateCode` and return its code with unchanged state before appending `crp:<parcelId>`. Register `SIGNUP_WINDOW_CLOSED`, `PARCEL_NOT_PROGRAM_ELIGIBLE` and `ACREAGE_REPORT_LATE` in `tools/tool-codes.ts#TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`, and pass the same `gates` object into the `crpEnrollmentEffects` call so its emitted `gateCode` is truthful. Add the signup window to `get_programs`'s pre-enrollment disclosure (CRP-05).

- **Positive regression:** enroll on day 300 (inside 259–345) with a timely report → success with `gateCode: 'OK'`.
- **Negative regression:** enroll on day 100 → `SIGNUP_WINDOW_CLOSED`, unchanged state, no cash; a late report yields `ACREAGE_REPORT_LATE` before the signup check.

---

## CRP-03 — Medium — Acreage gate is not parcel/crop-scoped and ignores the 5% tolerance

**Evidence.** `leases.ts:2167-2175` accepts any `acreage_report:` entry whose `yearIndex` matches, with no crop or parcel linkage; a filed corn report for the home field therefore unlocks the 35-acre CRP strip. `programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5:923` and `#acreageSpotCheck:1748-1796` are consumed only by `fsa.ts#fsaPaymentReadout` and `postFsaArcPlc:1588-1592` (ARC/PLC); no CRP caller exists.

**Exact fix.** In `leases.ts#enroll_crp`, resolve the crops of the fields on `parcelId`, require `filedAcreageFor(applications, yearIndex, crop) !== null && acreageReportTimely(...)` for at least one such crop, and run `acreageSpotCheck({filedAcres: report.filedAcres, plantedAcres: <parcel cover acres>, tolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT})`; reject a failed check with a specific code and `enablingTool: 'file_acreage_report'`. Reuse the same helpers in the `CrpEnrollmentGateInput` built for CRP-02.

- **Positive regression:** a timely report naming the parcel's crop/acres enrolls successfully.
- **Negative regression:** a report for an unrelated crop, or a filed-vs-cover variance above 5%, returns a specific rejection with unchanged state.

---

## CRP-04 — Medium — No 10–15 year term; enrollment is an indefinite annuity

**Evidence.** `engine/calibrated-finance.ts#CALIBRATED_PROGRAMS.crp.minContractYears/maxContractYears:359-360` and `#crpContractYears:402-408` are published through `get_programs` (`observe.ts:1390-1393`), but the only persisted enrollment key is the unscoped `crp:<parcelId>` (`leases.ts:2221`). `crpRentalNight` has no start-year or expiry check (`transfers-night.ts:361-470`), so the rental repeats for every future year. `lat.md/information-programs.md:41` documents this as metadata-only, and `lat.md/scoring.md` has no CRP bucket/liability.

**Exact fix.** Persist a typed CRP enrollment record (or a `crp:<parcelId>:<startYearIndex>` marker) with `startYearIndex`, `contractYears = crpContractYears()` and an `expiresAtYearIndex`; read it in `crpRentalNight` to skip/expire parcels past the term and emit a `CRP_CONTRACT_EXPIRED` notice; publish `startYearIndex`, `remainingYears` and `expiresAtYearIndex` in `get_programs`. Keep `unenroll_crp` as the early-exit path with the existing clawback. Mirror the marker key in `crpConservationConflict`, `assertProgramsState` and the `observe-views.ts` hint.

- **Positive regression:** rental posts in each contracted year and stops after `crpContractYears()` with an expiry notice and cleared marker.
- **Negative regression:** one parcel's expiry does not affect another parcel's independently started contract; `unenroll_crp` still clears only the named parcel.

---

## CRP-05 — Medium — Late enrollment silently forfeits the year; eligibility/timing undisclosed before enrollment

**Evidence.** `crpRentalNight` stamps `crp_paid:<year>` inside the sweep-day branch even when no parcels are enrolled or all amounts are zero (`transfers-night.ts:358-359,464-470`), so an enrollment after day 275 (or 200) yields no payment that year. `enroll_crp` has no payment-day gate (`leases.ts:2127-2256`). Before enrollment, `get_programs` emits no CRP row (`observe.ts:1375-1407`), `buildObservation` adds no `crp:rental` deadline (`observe-alerts.ts:1014-1016`), and the only eligible-parcel list is the `apply_grant` redirect response (`tools/registry/programs.ts:521-542`) — which an agent discovers only by attempting a CRP application. The published signup window (days 259–345) extends past the sweep day 275, so a window-valid enrollment can be too late to pay.

**Exact fix.** (a) Publish a pre-enrollment CRP discovery row in `get_programs` (eligible held parcels via `crpCatalogParcelEligible`, `paymentDay: crpPaymentDay()`, `signupWindow`, `acres`, `annualPaymentCents(parcel.acres)`) and add a `crp:eligibility` deadline/observation row before enrollment. (b) Do not stamp `crp_paid:<year>` when no CRP rental was due; or, if the sweep marker must remain for hash stability, gate `enroll_crp` after the sweep with `TOO_LATE_FOR_CR_PAYMENT` naming the next year, and disclose that in the same row. Register any new code in `tool-codes.ts`.

- **Positive regression:** before day 275 an agent reads the eligible parcel, payment day and expected rent, enrolls, and receives one payment.
- **Negative regression:** an enrollment after the sweep returns a specific late code with unchanged state (or a clearly disclosed deferral), not a silent zero-payment enrollment.

---

## CRP-06 — Low — Once-guard/payment readout gaps; read-tool enabling hint

**Evidence.** `get_programs` spreads `programsState.funds` untyped (`observe.ts:1382`) but publishes no `crpPaidForYear`, `annualPaymentCents`, `paidCents` or `remainingCapCents` for enrolled parcels (`1385-1406`). Its `crp_rental` deadline declares `enablingTool: 'get_programs'`, a read-only tool (`1397-1402`), while `buildObservation` correctly uses `enroll_crp` (`observe-alerts.ts:1015`).

**Exact fix.** In `observe.ts#get_programs`, add `paidThisYear: crpPaidForYear(funds, state.clock.yearIndex)`, `annualPaymentCents: crpAnnualPaymentCents(parcel.acres)` and `remainingCapCents = CALIBRATED_PROGRAMS.crp.annualCapCents - sum(paid amounts)` to each CRP parcel row; set the `crp_rental` deadline `enablingTool` to `enroll_crp` (or to `get_programs` only as a status read alongside an actionable tool).

- **Positive regression:** after the sweep the readout shows `paidThisYear: true` and the exact posted amount/cap remainder.
- **Negative regression:** before the sweep `paidThisYear: false` and `remainingCapCents` equals the full annual cap; no notice points only at a read tool.

---

## CRP-07 — Low — Orphan eligibility authority and dead provisional rate

**Evidence.** `engine/programs.ts#crpCatalogParcelEligible:300-304` has zero callers; `leases.ts:2143-2145` and `tools/registry/programs.ts#apply_grant:524-529` duplicate `.features.includes('program_eligible')`. `tools/registry/leases.ts#CRP_PAYMENT_CENTS_PER_ACRE:85-86` exports a 15,000c/acre "provisional" constant that is never read and contradicts the live 26,750c/acre calibrated band (`calibrated-finance.ts:385-390`).

**Exact fix.** Replace both inline feature checks with `crpCatalogParcelEligible(catalogParcel)`; delete `CRP_PAYMENT_CENTS_PER_ACRE` (or, if an operator read needs it, alias it to `crpRentalCentsPerAcre()` with a comment that it is derived, not provisional). Add a small doc/source parity check that no `15000` CRP rate literal remains in `leases.ts`.

- **Positive regression:** both tools accept/reject the same parcels through one helper; any rate readout equals the calibrated midpoint.
- **Negative regression:** an unknown or non-`program_eligible` parcel is still rejected, and no file still advertises 15,000c/acre as the CRP rate.

---

## CRP-08 — Low — Provider schema omits the advertised `leaseId`

**Evidence.** `leases.ts#enroll_crp:2126` says "A leased parcel needs an active leaseId" and the handler reads `leaseId`/`lease_id` (`:2133`), but the generated provider schema derives keys from `tools/input-schema-fallbacks.json` where `enroll_crp` lists `parcelId` but no `leaseId`. `registry.ts#mutationToolArgKeys:392-413` further narrows to description words, so `leaseId` cannot be expressed by a native tool caller even though dispatch's domain key vocabulary contains it.

**Exact fix.** Add `leaseId`/`lease_id` to `enroll_crp` in `tools/input-schema-fallbacks.json`/`TOOL_ARG_KEYS_BY_NAME` (and to `AUDITED_TOOL_ARG_KEYS` as `honoured`), or give `enroll_crp` a hand-written closed schema declaring `parcelId`, `leaseId` and `action`; add a required alternative for the leased branch in `registry.ts#REQUIRED_TOOL_ARGS`.

- **Positive regression:** a provider call with `parcel_id` + `lease_id` for a leased eligible parcel reaches the handler and enrolls with a `CRP_COVER` restriction.
- **Negative regression:** an unknown/inactive `leaseId` returns a specific `VALIDATION_ERROR` with unchanged state; schema parity test enumerates `leaseId` for this tool.

---

## CRP-09 — Low — Stale planting-block description and enrolled-parcel hint

**Evidence.** `leases.ts:2126` claims enrollment "blocks cash-crop planting", but `tools/registry-work-order-planting.ts:897-909` allows planting and records a `crp_planting` violation. `engine/observe-views.ts:1695-1705` maps an already-enrolled `crp:` application to `enablingTool: 'enroll_crp'` again.

**Exact fix.** Rewrite the `enroll_crp` description as "records a `crp_planting` violation and forfeits the rental when cash-cropped"; change the `crp:` branch of `observe-views.ts#programHints` to `unenroll_crp` for an enrolled parcel (or `get_programs` for a status read).

- **Positive regression:** description and hints match the reactive-violation/penalty behavior; a doc test forbids "blocks" for this tool.
- **Negative regression:** the hint never suggests `enroll_crp` for a parcel already carrying `crp:<id>`.

---

## Resolved since prior audit (do not re-report as open)

- **`crpEnrollmentEffects` production caller** — `leases.ts:2249-2254`; prompt note confirmed `source-verified` (stage 4/6). The remaining issue is that its `gateCode` is forced OK (CRP-02), not that it is dead.
- **CRP cash posts once at Night under the calibrated band** — `transfers-night.ts:358-359,420-451`, `calibrated-finance.ts:416-422`; prompt note confirmed. The once-guard itself is sound; only its readout is weak (CRP-06).
- **`apply_grant` CRP `UNSUPPORTED` + `enrollingTool: enroll_crp`** — intentional redirect at `tools/registry/programs.ts:520-543`; prompt note confirmed, not re-reported.
- **`get_programs` publishes the CRP payment day for enrolled state** — `observe.ts:1395-1400`; prompt note confirmed. Pre-enrollment/typed-readout gaps are CRP-05/CRP-06.
- **Prior F-05 (doc routing claim)** — current `lat.md/information-programs.md:37` and `programs.ts#allocateExtendedPrograms:673-705` are accurate; not re-opened (`source-verified`).
- **Prompt caveat "provisional rate"** — the live rate is calibrated; only a dead 15,000c constant remains, re-registered as the low-severity CRP-07.
- **Prompt caveat "unknown-parcel eligibility"** — handled non-destructively at runtime (`leases.ts:2151-2165`), but through duplicated inline logic, re-registered as CRP-07 rather than an open blocker.
- Prior folder IDs **F-01, F-02, F-03, F-04** were re-derived against current source and re-registered as CRP-02, CRP-04, CRP-09 and CRP-03 respectively; they are treated as `historical` leads, not evidence of current status.
