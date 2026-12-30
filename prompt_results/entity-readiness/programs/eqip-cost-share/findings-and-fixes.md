# EQIP findings and fixes

Re-derived on 2026-12-29 from the current tree. Evidence class for every finding
below is `source-verified`; where a committed test already encodes the present
behaviour it is noted separately as `committed-artifact`. No runtime probe was
run, so none of these are `runtime-probed`.

Ranking legend: **Critical** blocks the entity outright; **High** defeats a
documented gate; **Medium** leaves a documented guarantee only partially
enforced; **Low** is correctness/observability hygiene.

---

## EQ-03 — High — Preapproval can be recorded after practice work (STILL OPEN)

**Evidence.** `apply_eqip_preapproval` (`src/farmbench/tools/registry/programs.ts:1412`)
never inspects `state.workOrders` or the ledger for completed practice work, and
its marker `eqip_preapproval:<year>:<field>:<practice>` (`eqipPreapprovalKey`,
`:214`) carries no day. `apply_grant` only refuses `PRACTICE_BEFORE_APPROVAL`
when no preapproval exists at claim time (`:907`–`920`). The committed test
`tests/unit/engine/wave-i-certifications-programs.test.ts:219`–`250` proves the
sequence: work → claim rejected → `apply_eqip_preapproval` → claim succeeds
(`committed-artifact`).

**Fix.**
- Persist the approval day in the marker (e.g.
  `eqip_preapproval:<year>:<field>:<practice>:<day>`) or a typed preapproval
  record, and compare it with the earliest `startedTick`/`createdTick` of any
  completed work order on the field.
- In `apply_eqip_preapproval`, return `PRACTICE_BEFORE_APPROVAL` when any work
  order for that field (and, after EQ-02, for that practice) is already
  complete.
- In `apply_grant`, reject with `PRACTICE_BEFORE_APPROVAL` when the preapproval
  day is after the completing work order's day.

**Regression (positive).** Preapprove on day 10, complete work on day 20, claim
on day 21 → `OK`.
**Regression (negative).** Complete work on day 20, preapprove on day 21, claim
on day 22 → `PRACTICE_BEFORE_APPROVAL` with `enablingTool: 'apply_eqip_preapproval'`.

---

## EQ-02 — High — Cost basis is over-broad (STILL OPEN)

**Evidence.** `eqipWorkOrderCostCents` (`src/farmbench/tools/registry/programs.ts:363`)
sums every `expense`-type debit on every ledger posting whose memo mentions any
completed work order on the field. `practiceWorkOrderIds` (`:830`) is every
completed work order on the field regardless of operation or practice. Any
planting/fertilizer/repair work on the field therefore prices the 50% EQIP share
(`resolveEqipCostBasis`, `:402`). The committed test
`tests/unit/tools/enh-eqip-cost-basis.test.ts:128`–`156` books a seed expense
against a `plant` work order and asserts the EQIP payment is 50% of that cost
(`committed-artifact`).

**Fix.**
- Restrict `practiceWorkOrderIds` to work orders whose `operation` (and optional
  `practice` attribute) matches the claimed conservation practice.
- Restrict the expense accounts counted to practice-eligible cost accounts (e.g.
  seed/establishment/contractor for cover crop), not all expense accounts.
- Only accept a state-bound cost when a practice-matching work order exists.

**Regression (positive).** A `cover_crop` work order with a 40,000 c seed debit
pays `min(0.5 × 40,000, 40 × 3,800) = 20,000 c`.
**Regression (negative).** A field with an unrelated `plant` work order whose
seed debit is 40,000 c claims `cover_crop` → cost basis must not use that
debit; it falls back (flagged) or rejects.

---

## EQ-01 — Medium — Live payment lag diverges from the calibrated band

**Evidence.** `COST_SHARE_DEFINITIONS.eqip.paymentLagDays` is
`CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays` = 60
(`src/farmbench/tools/registry/programs.ts:148`), while the published band is
60–120 days (`CALIBRATED_PROGRAMS.eqip`, `calibrated-finance.ts:359`). The
midpoint helper `eqipReimbursementLagDays()` = 90 (`:349`) has no live caller
(only `tests/programs-authority.test.ts`). The per-acre rate is correctly the
band midpoint (3,800), so only the lag diverges.

**Fix.** Set `paymentLagDays: eqipReimbursementLagDays()` in
`COST_SHARE_DEFINITIONS.eqip` (or publish the min-lag choice in
`lat.md/information-programs.md` and add a regression pinning the choice).

**Regression (positive).** A day-10 EQIP claim schedules `dueDay` = 10 + 90.
**Regression (negative).** A test asserts `definition.paymentLagDays ===
eqipReimbursementLagDays()` and fails while the min (60) is used.

---

## EQ-06 — Medium — Conservation gate is narrow and unscoped by year

**Evidence.** `apply_grant` (`programs.ts:991`) and `apply_eqip_preapproval`
(`:1466`) set `conservationCompliant` from a single violation kind
(`crp_planting`) and do not filter by `violation.yearIndex`. Manure, irrigation,
spray-buffer and other conservation-relevant violation kinds are ignored; a
single historical `crp_planting` violation blocks EQIP forever.

**Fix.** In both handlers derive compliance from the set of
conservation-relevant `ViolationKind`s (e.g. `crp_planting`, `manure_runoff`,
`manure_window`, `manure_frozen`, `irrigation_allocation`, `spray_buffer`) and
scope it to `violation.yearIndex === state.clock.yearIndex`. Extract the rule
into one helper (`conservationCompliantForEqip(state)`) shared by preapproval
and claim.

**Regression (positive).** A `manure_runoff` violation recorded this year
blocks the claim with `CONSERVATION_NONCOMPLIANCE`.
**Regression (negative).** A `crp_planting` violation recorded in year 0 does
not block a year-1 EQIP claim.

---

## EQ-07 — Medium — Preapproval practice is unbounded free text

**Evidence.** `apply_eqip_preapproval` validates only `practice !== ''`
(`programs.ts:1447`); `ExtendedProgramDefinition` has no `practices` field
(`engine/programs.ts:511`); `apply_grant` never compares `practice` to a
published list. Any string (e.g. `'anything'`) can be preapproved and claimed.

**Fix.** Publish an `EQIP_PRACTICES` allowlist (e.g. `cover_crop`,
`nutrient_management`, `habitat_strip`, aligned with
`src/farmbench/catalog/data/ecosystem-markets/programs.json`) and reject
unknown practices in both `apply_eqip_preapproval` and `apply_grant` with
`VALIDATION_ERROR` plus the allowed list.

**Regression (positive).** `practice: 'cover_crop'` preapproves and claims.
**Regression (negative).** `practice: 'anything'` is refused with a validation
error naming the allowed practices.

---

## EQ-04 — Medium — `allocateExtendedPrograms` / ranked allocation is advisory-only

**Evidence.** `allocateExtendedPrograms` (`src/farmbench/engine/programs.ts:673`)
and `rankProgramApplications` (`calibrated-finance.ts:633`) appear only in
public barrels and `api-manifest.json`; `rg` finds no live engine caller. The
live pool is first-come-first-served in apply order.

**Fix.** Either call `allocateExtendedPrograms` from the EQIP application path
(ranking pending applicants by `conservationBenefitScore` then cost) or label the
helper explicitly advisory in `lat.md/information-programs.md` and mark the
readout `advisoryOnly: true` so an agent is not misled.

**Regression (positive).** Two pending EQIP applications whose combined request
exceeds the pool are awarded in ranking order.
**Regression (negative).** A claim submitted after the pool is exhausted
returns `FUNDS_EXHAUSTED` rather than silently truncating without disclosure.

---

## EQ-05 — Medium — `fieldInfrastructureServiceFactor` has no EQIP caller

**Evidence.** `fieldInfrastructureServiceFactor`
(`src/farmbench/engine/infrastructure-service.ts:230`) is exported and used only
inside `infrastructure-service.ts:268`; the EQIP cost basis and conservation
gate never consult it. Practice condition is judged only by the presence of a
completed work order or an expense (EQ-02/EQ-03).

**Fix.** Either gate the EQIP cost basis on the field's infrastructure service
condition (e.g. reduce eligible cost when the factor falls below a published
threshold) or delete the unused export and document the practice condition rule
in `lat.md/information-programs.md`.

**Regression (positive).** A field whose service factor is below the published
threshold cannot claim the full cost-share basis.
**Regression (negative).** A well-maintained field keeps the full factor and is
unaffected.

---

## EQ-10 — Medium — CRP stacking conflict is farm-wide, not acreage-scoped

**Evidence.** `programStackingConflict` (`engine/programs.ts:78`) compares
normalized program ids only. Any `crp:<parcel>` entry blocks every EQIP claim,
and any EQIP claim blocks `enroll_crp` on every parcel
(`leases.ts:2531`–`2550`).

**Fix.** Resolve the EQIP `fieldId` to its parcel (`state.fields` →
`parcelId`) and only return `PROGRAM_CONFLICT` when the conflicting CRP entry is
on that parcel; likewise scope `enroll_crp` to conflicts whose field sits on the
target parcel.

**Regression (positive).** CRP on parcel A and an EQIP claim on a field in
parcel B both succeed.
**Regression (negative).** CRP on parcel A blocks an EQIP claim on a field in
parcel A with `PROGRAM_CONFLICT`.

---

## EQ-11 — Medium — Different practice labels re-claim the same field acreage

**Evidence.** The once-only guard `eqipAlreadyPaid` (`programs.ts:293`) keys on
`(year, field, practice)`, and the only acre check is per-call
`acres <= field.acres` (`:880`). Two different practice strings on one field can
each claim the full field acreage, and each can reuse the same field-wide
work-order expense basis (EQ-02).

**Fix.** Persist cumulative claimed acres per `(year, field)` (e.g.
`eqip_acres:<year>:<field>`) and refuse a claim that would exceed
`field.acres`; consume the shared cost basis once.

**Regression (positive).** A second practice claim with remaining field acreage
is capped at the remaining acres.
**Regression (negative).** A second practice claim that would exceed the field's
acreage is refused with `VALIDATION_ERROR` naming the remaining acreage.

---

## EQ-08 — Medium — Paid EQIP claim emits a daily "application pending" notice

**Evidence.** `src/farmbench/engine/finance/compliance-night.ts:140`–`160`
filters `/^(arc_plc|crp|eqip|disaster|cost_share):/`. The paid EQIP marker
`eqip:<field>:<practice>:<year>` (`eqipClaimKey`, `programs.ts:232`) matches, so
a paid claim generates `PROGRAM_APPLICATION_PENDING` every Night forever.

**Fix.** Exclude the `eqip:` claim marker (and the `eqip_preapproval:` marker)
from the pending filter, or record EQIP applications under a pending-excluded
prefix and change the regex to match only true pending ids.

**Regression (positive).** After a paid EQIP claim no
`PROGRAM_APPLICATION_PENDING` notice is emitted.
**Regression (negative).** A genuinely pending ARC/PLC election still emits the
pending notice.

---

## EQ-09 — Low — Two documented result codes are unreachable from the public surface

**Evidence.** `evaluateExtendedProgram` can return `CALLER_COST_REJECTED`
(`engine/programs.ts:594`) and `PREAPPROVAL_REQUIRED` (`:619`), but `apply_grant`
never passes `declaredCostCents` or `preapprovalRecords`/`preapprovalKey`
(`programs.ts:1004`–`1025`). Only direct engine callers/tests reach them.

**Fix.** Have `apply_grant` pass the caller's `declaredCostCents` (when
supplied) so the engine returns `CALLER_COST_REJECTED`, and pass the
preapproval record/key so `PREAPPROVAL_REQUIRED` is the standard preapproval
rejection; or remove the dead codes from the public surface.

**Regression (positive).** A claim with `declaredCostCents` is refused with
`CALLER_COST_REJECTED` and the field is echoed in `ignoredArgs`.
**Regression (negative).** A claim without preapproval returns
`PREAPPROVAL_REQUIRED` (not a generic validation error).

---

## EQ-12 — Low — `get_programs` does not decode EQIP state

**Evidence.** `get_programs` (`src/farmbench/tools/registry/observe.ts:1406`)
publishes `programsState` raw plus FSA and CRP readouts; there is no EQIP
readout for preapproval status, per-field pending claims, due day or next
enabling tool. Only `scheduledDeadline` (`observe-alerts.ts:735`) surfaces the
grant due day.

**Fix.** Derive an `eqip` readout block from `programsState.applications` and
`scheduled` (field, practice, preapproval day, claim status, `dueDay`,
`enablingTool`) using the same state authority the handler uses.

**Regression (positive).** `get_programs` returns the preapproved practice and
the scheduled due day for a claimed field.
**Regression (negative).** A field with no preapproval reports
`enablingTool: 'apply_eqip_preapproval'`.

---

## Resolved / not re-reported

Confirmed in current source (source-verified), consistent with the prompt's
post-remediation notes:

- `evaluateExtendedProgram` returns the documented rejection codes
  (`INVALID_APPLICATION`, `DEADLINE_PASSED`, `MISSING_DOCUMENT`,
  `PROGRAM_CONFLICT`, `PRACTICE_BEFORE_APPROVAL`, `CONSERVATION_NONCOMPLIANCE`,
  `DISASTER_PREREQUISITE_MISSING`, `FUNDS_EXHAUSTED`) and `apply_grant` writes a
  state-bound record settled once by `grantReceiptsNight`.
- Stacking conflict includes `eqip:crp` in both `apply_grant` and
  `evaluateExtendedProgram`.
- `fieldInfrastructureServiceFactor` is exported but has no EQIP caller
  (recorded as EQ-05 rather than a resolved item).

## Historical

Prompt context records EQ-01…EQ-07 as open in the prior matching audit, with
EQ-03 High. This pass re-verified all seven as still present in the current
source; no prior report displaced this source-first finding.

