# Stage 2 — Enrollment

**Stage verdict:** **Fully functional for a single enrollment per field-year** (source-verified). Immediate annual cash posts through one balanced ledger entry with a once-key; payment is state-derived; IDs are monotonically bounded. The historical Critical mint finding is **resolved** by a per-field-per-year cycle guard (see [findings-and-fixes.md](findings-and-fixes.md), Resolved section).

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| One registry entry, `enroll_land_enterprise`, `operations`, `M/A/E`, order 158 | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` | source-verified |
| Handler accepts `fieldId`/`field_id`, `kind`, `acres` | `stringArgAny(input,'fieldId','field_id')`, `stringArgAny(input,'kind')`, `numberArg(input,'acres',0)` in tool entry; `src/farmbench/tools/input-schema-fallbacks.json#tools.enroll_land_enterprise` admits all three plus aliases | source-verified |
| `conservation_easement` vs `hunting_lease` validated against closed table | `isLandEnterpriseId` in `src/farmbench/engine/land-enterprises.ts` | source-verified |
| Unknown kind rejects non-destructively with valid kinds + bands | tool entry `UNKNOWN_PRODUCT` branch | source-verified |
| Field existence, acreage bounds, record cap | `enrollLandEnterprise`: `UNKNOWN_FIELD`, `VALIDATION_ERROR` for `acres<=0 || >field.acres`, `RECORD_CAP_EXCEEDED` at `FOUNDATION_BOUNDS.maxLandEnrollments` (=12 in `src/farmbench/engine/state/foundation-seams.ts`) | source-verified |
| Duplicate active enrollment and same-year-cycle guards | `enrollLandEnterprise` lines 218-229 (`enrollments.some(...expiresYearIndex>=year)` and `cycles.some(...yearIndex===clock.yearIndex)`) → `PRECONDITION_FAILED` | source-verified |
| Payment is state-derived, not caller-supplied | `annualPaymentCents = round(acres * band * remainingDays / 365)` with `remainingDays = 365 - clock.day + 1` | source-verified |
| Immediate cash posting, once-keyed | `postLedgerEntry(..., 'land-payment:'+enrollment.id)` crediting `gov_payments`/`other_income` and debiting `cash`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified |
| Bounded enrollment IDs | `nextLandEnrollmentSequence` from highest numeric suffix and persisted `funds.land_enrollment_seq`; id `LAND-${kind}-${year}-${seq}` | source-verified |
| Fractional-acre rounding | `enrolledAcres = Math.round(acres*100)/100` | source-verified |
| Failure paths keep input state | handler returns `{state, code, data}` with the original `state` on every rejection; dispatcher commits `result.state` (`dispatcher.ts:1556`, commit after) | source-verified |
| Prior Critical "mint by enroll/terminate/re-enroll" | historical finding; current source contains `LandEnterpriseCycle` and a same-field/same-year guard | historical → resolved |

## Complete trace

- **Public tool / action and exact schema:** `enroll_land_enterprise` / `enroll_land_enterprise`, `domain: 'operations'`, `action: 'enroll_land_enterprise'`, `phase: 'M/A/E'`, `order: 158`. Input schema generated via `fallbackArgKeysFor` with `fieldId`, `field_id`, `kind`, `acres` (plus `enrollmentId`, `enrollment_id` aliases) — `input-schema-fallbacks.json#tools.enroll_land_enterprise`; no explicit `inputSchema`; no `REQUIRED_TOOL_ARGS` entry, so the handler enforces requiredness (missing acres → `numberArg(...,0)` → `VALIDATION_ERROR`).
- **Registration and availability predicate:** single spread in `tools/registry.ts`; no `available`/`prerequisite` so available from opening state in M/A/E; `availableToolsForState` admits it; dispatcher phase check `isToolAvailableInPhase` and non-interactive-night guard pass in M/A/E.
- **Handler:** `landEnterpriseToolEntries` enroll branch → `enrollLandEnterprise(state, fieldId, kind, acres, state.clock)` → `OK` with `landEnterpriseStatusView(result.state)` merged in.
- **Engine mutation:** `sweepExpiredLandEnterprises` first; validate; build `LandEnrollment` (duty with `firstDutyDueDay`); post balanced ledger entry once; set `field.enrolledAcres` and, only for full-commitment conservation, `field.enterpriseUse`; append notice with `uniqueNoticeId`; stamp `land_enrollment_seq` in `programsState.funds`; append enrollment to `extendedSystems.landEnterprises` via `withLandEnterpriseCycles`.
- **Scheduler / Night caller:** none at enrollment (cash posts synchronously); Night later uses the persisted enrollment (`events.ts#createEventSystem` → `advanceLandEnterpriseNight`).
- **Persisted state and invariants:** `LandEnterpriseState` on `ExtendedSystemsState`, `programsState.funds`, `finance.cashCents`, `ledger`, `notices`, `fields[*].enrolledAcres/enterpriseUse`. `assertLandEnterpriseState` checks array bound, id uniqueness, valid kind, field existence, acres bounds, day/year bounds, safe-integer payment, and unique active field; cycle validity and unique `fieldId:yearIndex`.
- **Observation / alert:** enrollment result merges `landEnterpriseStatusView`; a notice `NOTICE-LAND-<id>` is posted; `landEnterpriseAlerts` publishes an active-entry alert and a due-duty alert with `enablingTool: 'honour_land_enterprise_duty'`.
- **Ledger / NAV settlement:** one credit to `gov_payments` or `other_income`, one debit to `cash`; cash balance recomputed from ledger. No receivable is posted; NAV memo bucket is excluded from totals (see stage 07).
- **Exact source symbols:** `land-enterprises.ts#enrollLandEnterprise`, `#nextLandEnrollmentSequence`, `#firstDutyDueDay`, `#sweepExpiredLandEnterprises`, `foundation-seams.ts#FOUNDATION_BOUNDS`, `ledger.ts#postLedgerEntry`, `invariants-extra.ts#assertLandEnterpriseState`.

## Checks and caveats

- **Receivable double-count:** source-verified none — payment hits cash once; `landEnterpriseNavBucket` is memo-only.
- **Caller-controlled economics:** none — per-acre band and proration come from published constants and clock; caller supplies only `fieldId`, `kind`, `acres`.
- **Rejection rollback:** pass — all rejections return the untouched input state, and the dispatcher commits only `result.state`.
- **Duplicate guard:** pass — a second active enrollment on the same field is refused regardless of kind; after termination the cycle guard refuses another enrollment on that field for the same year. (This is the fix for the historical Critical finding; current source verified.)
- **Partial acres:** enrollment accepts `0 < acres <= field.acres` and sets `enrolledAcres`; the cropping consequence is defective — see stage 03 / finding F-02.
- No runtime probe was performed.
