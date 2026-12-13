# Stages 1-3 - Orientation, enrollment, cropping stop

Source-only audit: no seed, no probe. All claims **source-verified** unless noted. Runtime behaviour **not re-probed**.

## Stage 1 - Orientation

Tools: `get_land_enterprise_status` (operations, phase `*`, readOnly, order 160), `get_observation`, `get_profit_levers`.

| Question | Source | Result |
| --- | --- | --- |
| Valid kinds and bands | `src/farmbench/engine/land-enterprises.ts#publishedLandEnterpriseBands` returned by `landEnterpriseStatusView` | `conservation_easement` (6,500 c/ac, restricts cropping, duty day 120, payment day 30) and `hunting_lease` (2,500 c/ac, no cropping restriction, duty day 90). Each band carries `earlyExitClawbackShare` 0.2 and `paymentAuthority: 'enrollment'`. |
| Restrictions and duty dates | same | `restrictsCropping`, `dutyDueDay`, `paymentDueDay` are all on the band. |
| Active enrollments | `landEnterpriseStatusView.enrollments` | Full `LandEnrollment` records (id, kind, field, acres, year/day, annualPaymentCents, expiry, duties with due dates and acknowledgement/breach flags). |
| Clawback previews | `landEnterpriseClawbackPreviewCents` via `landEnterpriseStatusView.clawbackPreviews` | Per-enrollment 20% preview. |
| Alerts: full or counts? | `landEnterpriseAlerts` | **Full alerts**, not counts: one per enrollment plus one per duty, with severity and `enablingTool: honour_land_enterprise_duty` for open duties. Also merged into observation alerts at `src/farmbench/engine/observe-views.ts:4515`. |
| Enrolled acres by field | `enrolledAcresByField` | Reports `enrolledAcres` and `croppableAcres` per enrollment. |

Stage 1 verdict: **fully functional** (read path). Evidence matrix: Exposed pass (`landEnterpriseToolEntries`), Reachable pass (no availability predicate; operations domain always active), Executed pass (pure view), Effective pass, Observable pass (alerts carry enabling tools and survive the observation alert merge), Settled n/a, Repeatable pass.

## Stage 2 - Enrollment

Tool: `enroll_land_enterprise` (operations, `M/A/E`, order 158), handler `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` -> `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`.

| Gate | Source-verified behaviour |
| --- | --- |
| Schema | Generated schema contains `fieldId`, `field_id`, `kind`, `acres` (from `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.json`). |
| Kind validation | Tool layer: unknown kind -> `UNKNOWN_PRODUCT` with `validKinds` and `bands`. |
| Field exists | `UNKNOWN_FIELD`. |
| Acres | Finite, > 0, <= `field.acres`, else `VALIDATION_ERROR`. Fractional acres are rounded to 2 decimals (`Math.round(acres*100)/100`). |
| Record cap | `FOUNDATION_BOUNDS.maxLandEnrollments` -> `RECORD_CAP_EXCEEDED`. |
| Duplicate guard | One entry per field while active (`entry.fieldId === fieldId && entry.expiresYearIndex >= clock.yearIndex`) -> `PRECONDITION_FAILED`; also cross-checked by `assertLandEnterpriseState` (duplicate active field throws). |
| Easement on a field already committed | If `restrictsCropping` and `field.enterpriseUse !== undefined` -> `PRECONDITION_FAILED`. |
| No live-crop check | **None** - enrollment is allowed on a field with a standing crop (see CL-2). |
| Immediate cash | `postLedgerEntry` with `gov_payments` or `other_income` credit and `cash` debit, once-key `land-payment:<id>`; `finance.cashCents` re-derived from the ledger. |
| Payment formula | `round(acres * ratePerAcre * remainingDays / 365)`, `remainingDays = max(1, 365 - day + 1)`. |
| Bounded ids | `LAND-<kind>-<year>-<sequence>` with sequence from `nextLandEnrollmentSequence` = max(existing suffix, persisted `land_enrollment_seq`) + 1. |

Stage 2 verdict: **partially functional** - all declared guards work, but there is no fallow/stand check and no once-per-year guard, which enables CL-1 (mint) and CL-2 (double use).

## Stage 3 - Cropping stop

| Path | Source | Result |
| --- | --- | --- |
| Flag write | `enrollLandEnterprise` lines 232-246 | `enterpriseUse: 'conservation_easement'` only when croppable acres become 0; `enrolledAcres` always written for easements. Hunting leases write nothing on the field (`restrictsCropping: false`). |
| Agronomy | `src/farmbench/engine/agronomy.ts:1212,1303,2048,2061` | GDD scaled by `croppingFractionForField`; fully committed fields skip development; zone development skips zones outside `croppingAcresZoneIds`. |
| Planting | `src/farmbench/tools/registry-work-order-planting.ts:624` | Refuses whole-field planting only when `field.enterpriseUse !== undefined` (full enrollment). |
| Partial acres | `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder`, `#zonesWithinCroppingAcres` | **No live callers** (grep across `src/farmbench` shows only the definitions). |
| Harvest | `src/farmbench/tools/registry-work-order-harvest.ts` | No `enterpriseUse` gate; an already-planted stand can be harvested after enrollment. |
| Hunting lease | `LAND_ENTERPRISES.hunting_lease.restrictsCropping === false` | Does not impose the conservation restriction - correct. |

Stage 3 verdict: **partially functional**. Full-acre easements stop development; partial-acre easements only scale GDD while the whole field remains plantable, and a standing crop survives enrollment.
