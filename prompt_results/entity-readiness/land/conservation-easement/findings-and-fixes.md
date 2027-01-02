# Findings and fixes — conservation easement

Re-derived from the current tree on **2026-12-29**. Every finding below is `source-verified`; runtime failure or success was **not** re-probed (no operator authorization). Committed tests are cited as `committed-artifact` only.

## Re-audit of the prompt's post-remediation notes

| Prompt note | Current source check | Status |
|---|---|---|
| `LAND_ENTERPRISES.conservation_easement` pricing and duty day | Present at `land-enterprises.ts:59-68` (6,500 c/ac, day 120, day 30 payment) | Confirmed |
| Duplicate/acre guards, unique id | Present (`land-enterprises.ts:240-263`, `:269-271`); duplicate collapses to `PRECONDITION_FAILED` | Confirmed (quality finding CE-07) |
| One ledger posting per enrollment | Keyed once-key `land-payment:<id>` (`:288-304`) | Confirmed |
| 20% clawback (`EARLY_EXIT_CLAWBACK_SHARE`) | Present (`:109`, `:423-426`); see CE-01 | Confirmed |
| Expiry frees the field | `sweepExpiredLandEnterprises` (`:365-404`) | Confirmed |
| `events.ts` calls `advanceLandEnterpriseNight` | `events.ts:1234` | Confirmed |
| CE-01 (Critical) enroll/terminate/re-enroll mint | **Re-scoped**: same-year re-enroll is blocked by the cycle guard; the mint is one cycle per field-year netting 80% of the prorated payment | Open — Critical |
| CE-02 (High) payment credited to cash and also counted in NAV | **Not present**: `landEnterpriseReceivable` is exposed in the breakdown but excluded from `total` (`scoring.ts:1054-1090`); committed test asserts NAV delta == cash delta | **Closed** (residual CE-11) |
| CE-03 (Medium) `paymentDueDay` never honoured | Confirmed: written/published only, payment prorated at enrollment | Open — Medium |
| CE-04 (Medium) enrollment accepts a standing crop | Confirmed: no `cropStand` check | Open — High |
| CE-05 economics not evidenced | Confirmed: no fixed-seed dispatcher probe; no opportunity-cost comparator | Open — evidence gap |

## Ranked findings

### CE-01 — Critical: enroll → terminate mints 80% of the prorated annual payment

- **Evidence (source-verified):** `enrollLandEnterprise` computes `annualPaymentCents = round(acres * 6_500 * remainingDays / 365)` (`src/farmbench/engine/land-enterprises.ts:264-267`) and posts it immediately. `terminateLandEnterprise` claws back only `round(annualPaymentCents * 0.2)` (`land-enterprises.ts:423-426`) and deletes `enterpriseUse`/`enrolledAcres` (`:474-486`). The same-year cycle guard (`:250-260`) blocks a second enrollment in that year but does not prevent the one-cycle payout.
- **Reproduction (source arithmetic):** 40 acres, day 1 → paid 260,000 c; terminate day 1 → 52,000 c back; net **+208,000 c** with the field immediately croppable and the day-120 duty never falling due (enrollment expired by termination). Re-enroll is refused in that year, so the leak is once per field-year per field.
- **Exact fix:** in `terminateLandEnterprise` (`src/farmbench/engine/land-enterprises.ts`), clash back the unearned rent, not only 20% of what was paid. Persist `paidCents` on `LandEnrollment` (and keep `annualPaymentCents` as the full contract value once CE-03 lands). Compute elapsed days and:
  `unearned = round(acres * rate * (remainingDaysAtExit) / 365)`;
  `clawbackCents = min(paidCents, max(round(paidCents * EARLY_EXIT_CLAWBACK_SHARE), unearned))`.
  Also refuse `terminateLandEnterprise` on the same day as enrollment if crop is standing (see CE-04).
- **Positive regression:** enroll 40 ac conservation_easement on day 1, terminate day 1 → net cash delta ≤ 0 (or at most one day's rent), field restored.
- **Negative regression:** enroll day 1, terminate day 200 → clawback equals unearned rent (≥20% floor); day 350 → 20% share; same-year re-enroll still `PRECONDITION_FAILED`.

### CE-02 — Closed: NAV does not double count the payment

- **Evidence (source-verified):** `landEnterpriseNavBucket` still sums active `annualPaymentCents` (`land-enterprises.ts:810-825`) and `assembleNav` exposes the line as `landEnterpriseReceivable` (`scoring.ts:1054`), but `total` (`scoring.ts:1056-1090`) and `navAssetTotalCents` (`scoring.ts:1495-1520`) exclude it. Cash already contains the payment. The committed test `enrollment payment is counted once in NAV` asserts `after.total - before.total === amountCents` (`tests/unit/engine/land-enterprises.test.ts:318-335`).
- **Residual:** the bucket is mislabelled and would double count for any consumer that sums symbol fields instead of using `total` — tracked as CE-11.

### CE-03 — Medium: published `paymentDueDay` is never honoured

- **Evidence (source-verified):** `LAND_ENTERPRISES.conservation_easement.paymentDueDay = 30` (`land-enterprises.ts:67`) is copied into the enrollment (`:278`) and published by `publishedLandEnterpriseBands` (`:94-101`) and status view (`:776-805`), but no production code reads it (grep `paymentDueDay` over `src/`). Payment posts at enrollment and is prorated by remaining days.
- **Exact fix:** either (a) schedule the payment: add `paidCents?: number` to `LandEnrollment`, stop posting in `enrollLandEnterprise`, and in `advanceLandEnterpriseNight` post `round(acres * LAND_ENTERPRISES[kind].annualPaymentCentsPerAcre)` once when `clock.day === paymentDueDay` (with `paymentDueDay = max(profile.paymentDueDay, enrolledDay)` when enrolled late), using once-key `land-payment:<id>`; or (b) if enrollment-time authority is intended, delete `paymentDueDay` from the band/enrollment and publish `paymentDay: enrolledDay` plus `proratedAnnualPaymentCents`. The audit expectation is (a).
- **Positive regression:** enroll day 1, tick Night day 30 → one ledger posting for 40 × 6,500 c; tick Night day 31 → no second posting.
- **Negative regression:** enroll day 200 with `paymentDueDay = 200` → one posting on enrollment/day; no proration inconsistency; terminate before day 30 → no payment was posted, so clawback is ≤0 (not a payout).

### CE-04 — High: enrollment accepts a field with a standing crop; harvest is not gated

- **Evidence (source-verified):** `enrollLandEnterprise` checks only tenure, acres, cap, duplicates and `field.enterpriseUse` (`land-enterprises.ts:236-263`); it never checks `field.cropStand`. `createPlantingWorkOrder` blocks `enterpriseUse` (`registry-work-order-planting.ts:685-698`) but `createHarvestWorkOrder` has no `enterpriseUse` gate (`registry-work-order-harvest.ts` has none).
- **Effect:** plant a crop, enroll the same field in an easement (full or partial), receive the payment, then harvest the standing crop. The conservation restriction is a label on a crop that is already in the ground.
- **Exact fix:** in `enrollLandEnterprise`, when `profile.restrictsCropping && field.cropStand !== undefined`, return `{ ok: false, code: 'FIELD_HAS_STANDING_CROP' }` (and surface it in the handler). Add the same `field.enterpriseUse !== undefined` gate and `enablingTool: 'terminate_land_enterprise'` to `createHarvestWorkOrder` in `registry-work-order-harvest.ts` before booking.
- **Positive regression:** plant corn on F-001, call `enroll_land_enterprise` → refused `FIELD_HAS_STANDING_CROP`; full enrollment then `harvest_field` → refused `PRECONDITION_FAILED` with `terminate_land_enterprise`.
- **Negative regression:** harvest the crop first, then enroll → OK; terminate → harvest/plant allowed.

### CE-05 — Medium (evidence gap): economics not evidenced

- **Evidence:** no fixed-seed public-dispatcher probe was authorized/run; no tool or observation publishes the crop opportunity cost of the enrolled acres. No profitability claim can be made for the entity.
- **Exact fix (verification):** add a fixed-seed dispatcher scenario (seed `audit-ce-20261229`, ruleset `realism_v1`, default `buildStartingState`, horizon 365 days) covering enroll → duty honour → harvest attempt → terminate, and a read-only opportunity-cost field on `landEnterpriseStatusView` (payment/acre vs a labelled crop-contribution estimate). Run it only when operator authorization is granted.
- **Positive regression:** the fixed-seed probe returns deterministic ledger/cash/NAV deltas and surfaces an opportunity-cost direction.
- **Negative regression:** no probe mutation when only reading status; `noLedgerPosting` holds for read tools.

### CE-06 — High: partial enrollment is not enforced by live cropping paths

- **Evidence (source-verified):** `rejectOversizedCroppingOrder` / `croppingAcresZoneIds` exist (`zone-fanout.ts:33-60`) but `createPlantingWorkOrder` invokes `planPlantFanout` without `croppingAcresField` (`registry-work-order-planting.ts:2007-2017`) and `createHarvestWorkOrder` invokes `planHarvestFanout` without it (`registry-work-order-harvest.ts:585-590`). `croppingFractionForField` (`agronomy.ts:1259-1268`) has zero production callers. Non-zoned agronomy only skips when `cropFullyCommittedForField` (requires full commitment, `agronomy.ts:1271-1278`). `createPlantingWorkOrder` books `field.acres` (`:895`, `:977-1005`, `:1143`, `:1179-1184`). The committed test explicitly expects partial enrollment not to scale per-field development (`tests/land-enterprise-gates.test.ts:74-99`).
- **Effect:** 10 enrolled acres on a 40-acre field still allows a 40-acre planting order; only zoned fields trim the later zones in the agronomy tick, so planted zones beyond croppable acres stall inconsistently.
- **Exact fix:** pass `croppingAcresField: { acres: field.acres, enrolledAcres: field.enrolledAcres ?? 0 }` to both `planPlantFanout` and `planHarvestFanout`; cap booked acres to `croppingAcresForLandEnterprise(field)` in `createPlantingWorkOrder` and to the croppable zone set in `createHarvestWorkOrder`. In `createAgronomySystem`, apply `croppingFractionForField` to per-field crop development (or convert partial enrollment into zone-level commitment) so partial acres stop developing.
- **Positive regression:** 10 of 40 acres enrolled → plant 40 ac returns `ACRES_EXCEED_CROPPABLE` with `enablingTool: 'terminate_land_enterprise'`; plant 30 ac succeeds; harvest 40 ac returns `ACRES_EXCEED_CROPPABLE`.
- **Negative regression:** full 40 ac enrolled → plant refused `PRECONDITION_FAILED`; terminate → 40 ac plant allowed.

### CE-07 — Medium: duplicate/conflict refusals are not specific and are mis-hinted

- **Evidence (source-verified):** `enrollLandEnterprise` returns the same `PRECONDITION_FAILED` for (a) an active enrollment on the field, (b) a same-year cycle, and (c) an occupied `enterpriseUse` (`land-enterprises.ts:250-263`) as for tenure failure (`:240-243`). The handler maps every `PRECONDITION_FAILED` to `enablingTool: 'create_lease'` (`registry/land-enterprises.ts:62-72`).
- **Exact fix:** return distinct codes from `enrollLandEnterprise` — `ALREADY_ENROLLED`, `FIELD_YEAR_ALREADY_ENROLLED`, `FIELD_IN_USE` — and in the registry handler select the hint by code (`ALREADY_ENROLLED` → `get_land_enterprise_status`; `FIELD_YEAR_ALREADY_ENROLLED` → `get_land_enterprise_status`; `PRECONDITION_FAILED` only for tenure → `create_lease`).
- **Positive regression:** enroll twice on F-001 → second returns `ALREADY_ENROLLED` and the hint is not `create_lease`.
- **Negative regression:** enroll on an unleased, non-owned parcel → `PRECONDITION_FAILED` with `enablingTool: 'create_lease'` (true tenure case).

### CE-08 — Low: enrollment schema lacks `required`, `kind` enum and field descriptions

- **Evidence (source-verified + committed-artifact):** generated schema comes from `fallbackInputSchema`; `enroll_land_enterprise` is absent from `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:505-629`), so the provider schema has no `required` array; the committed reference schema `docs/reference/tools/operations-12.json` confirms this. `kind` is a bare string; the closed vocabulary is enforced only inside the handler.
- **Exact fix:** add `enroll_land_enterprise: [['fieldId','field_id'],['kind'],['acres']]` to `REQUIRED_TOOL_ARGS` and a hand-written `inputSchema` (or a schema override) with `kind: { type: 'string', enum: publishedLandEnterpriseBands().map(b => b.id) }`, `acres: { type: 'number', exclusiveMinimum: 0 }`.
- **Positive regression:** call without `kind` → dispatcher returns `VALIDATION_ERROR` (no handler call); empty `acres` rejected at boundary.
- **Negative regression:** valid call → handler executes and returns `OK`.

### CE-09 — Low: a day-365 duty can escape breach at year rollover

- **Evidence (source-verified):** `firstDutyDueDay(120, enrolledDay)` returns `min(365, enrolledDay + 119)` (`land-enterprises.ts:188-191`), so an enrollment after day 246 gets due day 365. `advanceLandEnterpriseNight` sweeps expired enrollments first (`:584`, `sweep` at `:365-404`), then tests `clock.day > duty.dueDay` (`:588-593`); on the night of day 365 `365 > 365` is false, and on night of day 1 next year the enrollment has already been swept.
- **Exact fix:** evaluate unhonoured duties before sweeping expired enrollments in `advanceLandEnterpriseNight`, or treat `clock.day >= duty.dueDay` on the last day of the term as a breach, or clamp `firstDutyDueDay` to 364.
- **Positive regression:** enroll day 300, skip the duty, tick Night day 365 → breached flag set and 20% clawback booked once.
- **Negative regression:** honour the duty by day 365 → no breach notice, no clawback.

### CE-10 — Low: duty-breach and early-exit clawbacks stack with no cumulative cap

- **Evidence (source-verified):** a duty breach books `round(annualPaymentCents * 0.2)` (`land-enterprises.ts:596-603`); `terminateLandEnterprise` later books another `round(annualPaymentCents * 0.2)` (`:423-426`) with no reference to the breach. `LandEnterpriseCycle.clawedBackCents` records only the exit amount (`:427-433`).
- **Exact fix:** persist cumulative `clawedBackCents` on the enrollment (or derive it from ledger once-keys) and cap the total debited for one enrollment at `round(annualPaymentCents * EARLY_EXIT_CLAWBACK_SHARE)`.
- **Positive regression:** allow the duty to breach (20%), then terminate → total debit for the enrollment is 20%, not 40%.
- **Negative regression:** honour the duty, then terminate → 20% exit clawback.

### CE-11 — Low: `landEnterpriseNavBucket` is mislabelled as a receivable

- **Evidence (source-verified):** `landEnterpriseNavBucket` returns the full paid `annualPaymentCents` for active enrollments (`land-enterprises.ts:810-825`); `scoring.ts:1054` names it `landEnterpriseReceivable` and displays it in the breakdown while excluding it from `total`. The payment is already in cash, so the line is not a receivable.
- **Exact fix:** after CE-03 lands, return `0` once the annual payment has posted (only unpaid scheduled rent is a receivable). Until then, rename the breakdown field to `landEnterpriseContractValue` (or omit it) and document that it is excluded from `total`.
- **Positive regression:** NAV `total` unchanged by enrollment beyond cash; breakdown no longer shows an identical "receivable" equal to already-received cash.
- **Negative regression:** `reconcileNavBreakdown` stays balanced.

## Positive/negative regression harness (proposed, not run)

No test suite was executed. The regressions above are specified for implementation by the owning workstream; none were run during this audit.

---

## Implementation status (2027-01-01)

Every finding CE-01 … CE-11 is closed in the current tree. CE-01, CE-04, CE-06, CE-07 and CE-09 were already
fixed by the earlier mitigation round (`tests/unit/engine/v6-conservation-lease-fixes.test.ts`, CF-01 … CF-08);
this round closed CE-03, CE-05, CE-08, CE-10 and CE-11. Nothing is left as a follow-up.

| # | Severity | Status | Files / symbols | Test / probe evidence |
|---|---|---|---|---|
| CE-01 | Critical | **Implemented and verified** (in tree before this round) | `src/farmbench/engine/land-enterprises.ts#earlyExitClawbackCents` — exit claws back the unearned share of the prorated payment, floored at `EARLY_EXIT_CLAWBACK_SHARE` | `v6-conservation-lease-fixes.test.ts` CF-02 (day-1 exit returns almost the whole payment; full-season exit pays the 20% floor) |
| CE-02 | High | **Closed** (no change needed) | `src/farmbench/engine/scoring.ts#assembleNav` total excludes the memo line | `tests/unit/engine/land-enterprises.test.ts` "enrollment payment is counted once in NAV"; `tests/unit/scoring/wave5-nav-buckets.test.ts` |
| CE-03 | Medium | **Implemented and verified — resolved as option (b), enrollment-time authority** | `land-enterprises.ts#publishedLandEnterpriseBands` publishes `paymentAuthority: 'enrollment'` and `paymentDueDayAdvisory: true`; the same flags are persisted on the enrollment | `tests/land-enterprise-gates.test.ts` "published bands carry a payment due day and the booking authority" and "enrollment books once with a keyed posting and Night never rebooks"; `v6-conservation-lease-fixes.test.ts` CF-06 |
| CE-04 | High | **Implemented and verified** | `land-enterprises.ts#fieldHasLiveCrop` + `FIELD_CROP_IN_PROGRESS` refusal; `src/farmbench/tools/registry-work-order-harvest.ts` refuses `field.enterpriseUse !== undefined` with `enablingTool: 'terminate_land_enterprise'` | `v6-conservation-lease-fixes.test.ts` CF-05 (3 tests); live probe stage-2 plant/harvest refusals |
| CE-05 | Medium | **Implemented and verified** | `land-enterprises.ts#landEnterpriseOpportunityCost` + `LandEnterpriseStatusView.opportunityCost`; `landEnterpriseStatusView(state, catalog?)`; `get_land_enterprise_status` passes `context.catalog` | `v6-conservation-lease-fixes.test.ts` CF-10 (2 tests); `probes/probe-conservation-easement.seed.ts` + `.output.jsonl` (seed `audit-ce-20261229`) |
| CE-06 | High | **Implemented and verified** (in tree before this round) | `planPlantFanout`/`planHarvestFanout` receive `croppingAcresField`; `croppingAcresZoneIds`/`croppingFractionForField` have production callers in `agronomy.ts`; `ACRES_EXCEED_CROPPABLE` with `enablingTool: 'terminate_land_enterprise'` | `tests/land-enterprise-gates.test.ts` (partial-easement planting refusal, fan-out gate) and `v6-conservation-lease-fixes.test.ts` CF-01 |
| CE-07 | Medium | **Implemented and verified** (in tree before this round) | `enrollLandEnterprise` returns `DUPLICATE_ENROLLMENT` / `FIELD_ALREADY_ENROLLED` / `FIELD_CROP_IN_PROGRESS`; `registry/land-enterprises.ts#enablingToolForEnrollFailure` maps each to a resolving tool (`PRECONDITION_FAILED` remains the tenure case → `create_lease`) | `tests/unit/engine/land-enterprises.test.ts` duplicate guards; `v6-conservation-lease-fixes.test.ts` CF-03; live probe stage-5 re-enroll (`DUPLICATE_ENROLLMENT` → `get_land_enterprise_status`) |
| CE-08 | Low | **Implemented and verified** | `registry/land-enterprises.ts` `enroll_land_enterprise` `inputSchema`: required clauses (`allOf` anyOf groups), `kind` enum from `publishedLandEnterpriseBands()`, `acres` `exclusiveMinimum: 0`, per-field descriptions | `tests/unit/engine/land-enterprises.test.ts` dispatcher rejection is now `VALIDATION_ERROR` carrying the published kinds; `tests/land-enterprise-gates.test.ts` schema-required test |
| CE-09 | Low | **Implemented and verified** (in tree before this round) | `land-enterprises.ts#advanceLandEnterpriseNight` evaluates `evaluateLandEnterpriseDuties` before `sweepExpiredLandEnterprises` | `v6-conservation-lease-fixes.test.ts` CF-04 |
| CE-10 | Low | **Implemented and verified (this round)** | `LandEnrollment.clawedBackCents` persisted on a duty breach (`evaluateLandEnterpriseDuties`); `earlyExitClawbackCents` nets out what was already debited so the total for one enrollment is `max(published share, unearned rent)`; `assertLandEnterpriseState` validates the new field; `terminateLandEnterprise` no longer returns `-0` | `v6-conservation-lease-fixes.test.ts` CF-09 (breach then exit on day 350 owes 0; breach then day-2 exit still recovers the unearned remainder) |
| CE-11 | Low | **Implemented and verified (this round)** | `land-enterprises.ts#landEnterpriseNavCents` counts only unpaid contracted rent (an enrollment with no `land-payment:<id>` posting) — zero under enrollment-time authority, so the memo bucket no longer repeats cash | `tests/unit/scoring/wave5-nav-buckets.test.ts` (bucket 0 after enrollment, `total` moves once through cash); `tests/unit/w4-scoring.test.ts` "land-enterprise payment is exposed once, through cash only" still passes |

### Intentional behaviour changes

- `terminate_land_enterprise` now returns `amountCents: 0` (instead of `-0`) when the exit clawback is fully covered by a prior duty-breach debit.
- `get_land_enterprise_status` returns an extra optional `opportunityCost` array when the caller has a catalog; the field is absent from observations.
- An unpublished `kind` on `enroll_land_enterprise` is now rejected at the dispatcher boundary with `VALIDATION_ERROR` (was a handler `UNKNOWN_PRODUCT`); the error carries the published kind vocabulary.
- NAV memo line `landEnterpriseReceivable` is 0 for active enrollments (it previously repeated the paid contract value while being excluded from `total`).

### Comparability impact on committed artifacts

- `docs/reference/tools/operations-12.json` and other generated reference/golden artifacts that embed the
  `enroll_land_enterprise` schema (new `kind` enum, `acres` `exclusiveMinimum`, descriptions) or a navigation
  breakdown with a non-zero `landEnterpriseReceivable` are now stale. They were **not** regenerated
  (`bun run golden:update` / `api:manifest` are out of scope for this workstream); the field semantics are
  documented above.
