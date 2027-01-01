# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/78-conservation-lease-farmer.md`. Evidence class:
`source-verified` only — no runtime probe was performed.

Severity: **Critical** (core-loop blocker, state corruption, harness crash, or
money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable, or major compliance gap) · **Medium** (partial
mechanic, hidden state, or material agent friction) · **Low** (localized
schema/document/helper drift).

## Open findings

| Id | Severity | Finding | Exact file / symbol fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| CF-01 | High | Partial-acre conservation enrollment pays the agent but the whole field stays croppable, develops and harvests. `enrollLandEnterprise` stamps `enterpriseUse` only when `croppingAcresForLandEnterprise(...) <= 0`; `createPlantingWorkOrder` gates only on `field.enterpriseUse`; the agronomy tick skips only on `cropFullyCommittedForField`; the harvest tool has no acreage gate. Status advertises `croppableAcres < field.acres` while the planting path ignores it. | Either (a) reject partial enrollment (`acres !== field.acres` → `VALIDATION_ERROR`) or (b) make `enrolledAcres` the stand basis: pass `croppingAcresField` into `planPlantFanout`/`planHarvestFanout` in `registry-work-order-planting.ts`/`registry-work-order-harvest.ts`, gate `createPlantingWorkOrder` on `croppingAcresForLandEnterprise(field)`, and scale crop completion by `croppingFractionForField` (`agronomy.ts:1259`). | Enroll 40 of 100 ac on a zoned field; plant/harvest requests above 60 croppable acres are refused (or 60 ac planted) and `enrolledAcresByField.croppableAcres` matches the harvested acres. | Full-field enrollment still blocks all planting with `PRECONDITION_FAILED` + `enablingTool:'terminate_land_enterprise'`; hunting lease still leaves all 100 ac croppable. |
| CF-02 | High | Enroll on day 1 then terminate the same day retains 80% of the full annual payment (207,999 c on 40 ac easement) and frees the field for a full crop season. `terminateLandEnterprise` applies a flat `annualPaymentCents * EARLY_EXIT_CLAWBACK_SHARE` with no elapsed-day proration while the upfront payment is `acres * band * remainingDays/365` (full year on day 1). | Prorate the refund in `terminateLandEnterprise` (`land-enterprises.ts:423`): treat the payment as earned pro rata by days held, or claw back `annualPaymentCents * (1 - daysServed/365)` (floored at the 0.2 fee), or add a minimum-holding rule. | Enroll day 1, terminate day 1 → net cash ≈ 0 (or a small fee); enroll day 1, keep through day 365 → retains the full payment. | Full-season honouring then termination at day 364 does not over-claw (never below 0) and is balanced against `gov_payments`. |
| CF-03 | Medium | Every `PRECONDITION_FAILED` from `enrollLandEnterprise` (no tenure, duplicate active enrollment, same-year cycle, or existing `enterpriseUse`) is returned from the registry with `enablingTool:'create_lease'`. An agent refused for a duplicate enrollment or an already-easement field is sent to `create_lease`, which cannot resolve it. | Return distinct codes from `enrollLandEnterprise` (e.g. `DUPLICATE_ENROLLMENT`, `FIELD_ALREADY_ENROLLED`) or branch the `enablingTool` by cause in `landEnterpriseToolEntries` (tenure → `create_lease`; duplicate → `get_land_enterprise_status`; already-used → `terminate_land_enterprise`). | Duplicate enroll on a field returns a specific code and names `get_land_enterprise_status`/`terminate_land_enterprise`. | No-tenure refusal (terminated lease) still names `create_lease` and is not mislabelled as a duplicate. |
| CF-04 | Medium | A duty whose due day is pushed to 365 (easement enrolled after day 245; hunting lease after day 275) is never enforced. `firstDutyDueDay` returns `min(365, …)`; on the day-365 night `advanceLandEnterpriseNight` calls `sweepExpiredLandEnterprises` before evaluating duties, and `completedClock.yearIndex` has already incremented, so the enrollment is deleted without a breach or acknowledgement. | In `advanceLandEnterpriseNight` evaluate unhonoured duties before `sweepExpiredLandEnterprises`, or clamp `firstDutyDueDay` to `min(364, …)` so the last live night can breach. | Enroll day 250; on day 365 night without honouring → breach clawback posts. | Enroll day 1, honour by day 120 → no breach; expiry at year boundary still frees the field. |
| CF-05 | Medium | Enrollment does not refuse a field with a standing crop or pending crop orders, and the harvest work-order path has no `enterpriseUse`/`enrolledAcres` gate. An agent can plant, enroll the same field, collect the payment, and still harvest the stand. | In `enrollLandEnterprise` reject when `field.cropStand !== undefined` or a live field crop work order exists (`PRECONDITION_FAILED` with cause), and add an `enterpriseUse`/croppable gate to `createHarvestWorkOrder` in `registry-work-order-harvest.ts`. | Enrolling a field with a live stand returns a specific refusal naming `terminate_crop`/harvest completion. | After a clean harvest with no stand, enrollment succeeds; a full-field easement blocks harvest orders on that field. |
| CF-06 | Low | `paymentDueDay` is published in `publishedLandEnterpriseBands`, stored on every enrollment, and echoed by status/observation, but no engine caller consumes it. Payment posts immediately at enrollment (`paymentAuthority:'enrollment'`), so the field is misleading. | Remove `paymentDueDay` from `LAND_ENTERPRISES`/`publishedLandEnterpriseBands`/`LandEnrollment`, or label it explicitly as advisory in the status payload and docs. | Status no longer advertises a non-existent due day (or marks it advisory). | Enrollment-time payment and `paymentAuthority:'enrollment'` remain unchanged; no ledger behaviour shifts. |
| CF-07 | Low | The `LAND_ENTERPRISE_BREACH` notice maps to `enablingTool:'enroll_land_enterprise'` (`observe-alerts.ts:5645`), but the breached enrollment is still active and cannot be re-enrolled; the actionable tools are status/terminate. | Change the `LAND_ENTERPRISE_BREACH` entry in `observe-alerts.ts` to `get_land_enterprise_status` (or `terminate_land_enterprise`). | A breach alert points at `get_land_enterprise_status`; the enabling tool resolves. | The breach notice still fires once per enrollment/year and carries the clawback amount. |
| CF-08 | Low | `enrolledAcres = round(acres*100)/100` can collapse tiny inputs (e.g. `acres:0.001`) to `0`. The handler returns `OK`, posts the ledger entry, then the dispatcher rejects the commit as `VALIDATION_ERROR`/`INVARIANT_VIOLATION` because `assertLandEnterpriseState` requires `entry.acres > 0`. | In `enrollLandEnterprise`, reject when `enrolledAcres <= 0` (or require a minimum of `0.01` acre) before booking, returning `VALIDATION_ERROR`. | `acres:0.001` returns `VALIDATION_ERROR` with no ledger posting, no state change. | `acres:0.01` enrolls cleanly and passes `assertLandEnterpriseState`. |
| CF-09 | Low | The partial-acre gate helpers (`croppingFractionForField`, `rejectOversizedCroppingOrder`, `zonesWithinCroppingAcres`, and `planPlantFanout`'s `croppingAcresField`) have no production caller; only tests exercise them, which hid CF-01. | Wire `rejectOversizedCroppingOrder` into the whole-field and zoned planting/harvest paths, or delete the dead helpers so the surface does not imply partial-acre support. | A test exercising the public `plant_field` path observes the gate (not just `planPlantFanout` directly). | Full-field behavior unchanged; no new refusal for unenrolled fields. |

## Resolved / stale items (not re-reported as open)

| Prior item | Current status | Evidence |
|---|---|---|
| Same-year enroll → terminate → re-enroll cash mint | **Resolved.** `enrollLandEnterprise` refuses when `cycles.some(c => c.fieldId === fieldId && c.yearIndex === clock.yearIndex)`; `terminateLandEnterprise` appends the cycle. | `land-enterprises.ts:249-260`, `426-433` |
| `landEnterpriseNavBucket` folded into NAV at par while payment already cash (`F1`) | **Stale.** Current code exposes it only as memo `landEnterpriseReceivable` and excludes it from `total`; `lat.md/scoring.md:41` now says the same. | `scoring.ts:1054`, `1071-1092`, `lat.md/scoring.md:41` |

## Notes

- Every fix above is a source change; none was applied in this audit.
- A fixed-seed dispatcher probe would be needed to confirm runtime success;
  none was authorized.
- The prior report's schematic "F-01 assembleNav not exported" was a static-anchor
  artefact, not a defect: `assembleNav` is intentionally internal and called by
  `navCore` (`scoring.ts:992`, `1132`).

## Implementation status

All nine findings are **Implemented and verified** in source on 2026-12-30. The
audit evidence above is preserved as the pre-remediation record.

| Id | Severity | Status | Files / symbols changed | Evidence | Intentional behavior change |
|---|---|---|---|---|---|
| CF-01 | High | Implemented and verified | `tools/registry-work-order-planting.ts` (`createPlantingWorkOrder`, `createZonedPlantingWorkOrder`: `rejectOversizedCroppingOrder`, `croppingAcresField`); `tools/registry-work-order-harvest.ts` (`createHarvestWorkOrder`, `createZonedHarvestWorkOrder`: same) | `tests/unit/engine/v6-conservation-lease-fixes.test.ts` → "CF-01 partial-acre conservation enrollment stops cropping" (plant returns `ACRES_EXCEED_CROPPABLE`; status shows croppable remainder) | Partial enrollment no longer lets the whole field plant/harvest; whole-field planting of a partially enrolled field is refused, zoned planting is limited to zones within croppable acres |
| CF-02 | High | Implemented and verified | `engine/land-enterprises.ts` (`earlyExitClawbackCents`, `terminateLandEnterprise`, `landEnterpriseClawbackPreviewCents`) | v6 regression "CF-02 early-exit clawback prorates by days served" (day-1 exit nets ≈0; season-long exit pays the 0.2 minimum) | Early-exit clawback is the unearned share of the prorated payment, floored at `EARLY_EXIT_CLAWBACK_SHARE`; preview matches termination |
| CF-03 | Medium | Implemented and verified | `engine/land-enterprises.ts` (`DUPLICATE_ENROLLMENT`, `FIELD_ALREADY_ENROLLED`, `FIELD_CROP_IN_PROGRESS`); `tools/registry/land-enterprises.ts` (`enablingToolForEnrollFailure`); `tools/tool-codes.ts` (registered new codes) | v6 regression "CF-03 enrollment refusals name the resolving tool" (duplicate → `get_land_enterprise_status`) | Turnover/turnover refusal codes are distinct and mapped per cause instead of all `PRECONDITION_FAILED` |
| CF-04 | Medium | Implemented and verified | `engine/land-enterprises.ts` (`advanceLandEnterpriseNight` calls new `evaluateLandEnterpriseDuties` before `sweepExpiredLandEnterprises`) | v6 regression "CF-04 a day-365 duty still breaches" (late enrollment breaches on the rollover night) | A duty due on day 365 breaches on the next night before the expired enrollment is swept |
| CF-05 | Medium | Implemented and verified | `engine/land-enterprises.ts` (`fieldHasLiveCrop`; enroll refuses `FIELD_CROP_IN_PROGRESS`); `tools/registry-work-order-harvest.ts` (`enterpriseUse` gate + croppable gate) | v6 regression "CF-05 enrollment and harvest respect a standing crop" (easement over live stand refused; hunting lease allowed; harvest on enterprise field refused) | A conservation easement cannot be enrolled over a standing crop/live crop order; harvest refuses enterprise-use fields |
| CF-06 | Low | Implemented and verified | `engine/land-enterprises.ts` (`publishedLandEnterpriseBands`, `LandEnrollment` `paymentDueDayAdvisory`); `lat.md/land-water.md` (documented advisory timing) | v6 regression "CF-06 payment due day is explicitly advisory" | `paymentDueDay` remains published but is explicitly labelled advisory; payment still posts at enrollment |
| CF-07 | Low | Implemented and verified | `engine/observe-alerts.ts` (`LAND_ENTERPRISE_BREACH` map) | v6 regression "CF-07 breach notice points at a resolving tool" (`noticeEnablingTool('LAND_ENTERPRISE_BREACH') === 'get_land_enterprise_status'`) | Breach notice now points at a tool that can resolve an active enrollment |
| CF-08 | Low | Implemented and verified | `engine/land-enterprises.ts` (`enrolledAcres <= 0` check before payment) | v6 regression "CF-08 sub-cent acreage is rejected before booking" (`0.001` → `VALIDATION_ERROR`, no posting; `0.01` enrolls) | Sub-cent acreage is refused before booking instead of failing the invariant after booking |
| CF-09 | Low | Implemented and verified | `engine/zone-fanout.ts` wired via `tools/registry-work-order-planting.ts` / `tools/registry-work-order-harvest.ts`; `engine/agronomy.ts` (`zonesWithinCroppingAcres`, `croppingFractionForField` in `cropFullyCommittedForField`) | v6 regression CF-01/CF-05 planting/harvest paths exercise `rejectOversizedCroppingOrder`; `tests/land-enterprise-gates.test.ts` helper suite passes | Partial-acre gate helpers now have live production callers |

### Verification commands

```
bun test tests/unit/engine/v6-conservation-lease-fixes.test.ts --timeout 30000
bun test tests/unit/engine/land-enterprises.test.ts tests/unit/w3-land-water.test.ts
bun test tests/unit/engine/enh-eco-clawback.test.ts tests/unit/engine/enh-slice-15b.test.ts
bun test tests/unit/scoring/wave5-nav-buckets.test.ts --timeout 30000
bun test tests/land-enterprise-gates.test.ts --timeout 60000
bunx biome check <touched source + test files>
lat check
```

All targeted tests above pass. Unrelated pre-existing failures observed (not
in this scope): `tests/unit/engine/v3-owned-fixes.test.ts` (2 `create_lease` /
`lease_pasture` schema tests), `tests/unit/tools/result-code-inventory.test.ts`
(pre-existing unregistered emitted codes), and `lat check` (256 pre-existing
unmatched `@lat` anchors, none on `land-water.md` or the changed symbols).
