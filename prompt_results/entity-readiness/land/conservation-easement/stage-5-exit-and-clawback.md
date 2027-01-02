# Stage 5 — Exit and clawback

**Question:** does `terminateLandEnterprise` restore croppable acres and debit the published `EARLY_EXIT_CLAWBACK_SHARE` once, is a duty breach consequential rather than notice-only, and can the same acres be re-enrolled for a double payment?

**Stage verdict: Partial.** Termination restores the field and books a 20% clawback once; duty breaches are consequential (a real ledger debit). Re-enrollment is blocked for the same field-year. However, the combination of an enrollment-time prorated payment with a fixed 20% clawback makes an immediate enroll→terminate cycle an 80% payout with no acre sacrifice (CE-01, Critical). Two smaller defects remain (CE-09, CE-10).

## Complete trace

| Element | Current implementation | Evidence class |
|---|---|---|
| Public tool | `terminate_land_enterprise`; parses `enrollmentId/enrollment_id` | source-verified (`src/farmbench/tools/registry/land-enterprises.ts:77-110`) |
| Engine mutation | `terminateLandEnterprise(state, enrollmentId, clock)` | source-verified (`src/farmbench/engine/land-enterprises.ts:410-506`) |
| Clawback authority | `EARLY_EXIT_CLAWBACK_SHARE = 0.2`; `clawbackCents = round(annualPaymentCents * 0.2)` | source-verified (`land-enterprises.ts:109`, `:423-426`) |
| Ledger posting | debit `gov_payments`, credit `cash` up to available cash, remaining credit to `accounts_payable`; `cashCents` recomputed from ledger so cash never goes negative | source-verified (`land-enterprises.ts:429-459`) |
| Acre restoration | deletes `field.enterpriseUse` and `field.enrolledAcres` for `restrictsCropping` kinds | source-verified (`land-enterprises.ts:474-486`) |
| Cycle record | appends `{ enrollmentId, fieldId, kind, yearIndex: enrolledYearIndex, paidCents, clawedBackCents }` | source-verified (`land-enterprises.ts:427-433`) |
| Re-enroll guard | enrollment refuses when a cycle exists for the same `fieldId` and `yearIndex === clock.yearIndex` | source-verified (`land-enterprises.ts:250-260`) |
| Expiry sweep | `sweepExpiredLandEnterprises` drops records with `expiresYearIndex < clock.yearIndex` and frees their fields | source-verified (`land-enterprises.ts:365-404`) |
| Night caller | `events.ts` run (night phase) → `advanceLandEnterpriseNight` → sweep + duty-breach clawback | source-verified (`src/farmbench/engine/events.ts:1234`; `land-enterprises.ts:579-686`) |
| Duty breach | unacknowledged duty past due: clawback `round(annualPaymentCents * 0.2 * breached.length / duties.length)`, same cash/AP split, marks `breached: true` once, posts `LAND_ENTERPRISE_BREACH` notice | source-verified (`land-enterprises.ts:588-668`) |
| Duty honour | `honour_land_enterprise_duty` before due day; sets `acknowledgedDay`; `DUTY_OVERDUE` if late | source-verified (`land-enterprises.ts:508-575`) |
| Observation | `landEnterpriseAlerts` reports active enrollment and each duty state; status view publishes `clawbackPreviews` | source-verified (`land-enterprises.ts:688-735`, `:754-805`) |
| NAV | terminated enrollment disappears from `landEnterpriseNavBucket`; cash already reflects the clawback | source-verified (`land-enterprises.ts:810-825`; `scoring.ts:929`) |

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Termination restores acres | **Pass** | `enterpriseUse`/`enrolledAcres` deleted. |
| `EARLY_EXIT_CLAWBACK_SHARE` debited once | **Pass** | One ledger posting per call; enrollment removed from active list so a repeat call returns `UNKNOWN_ID`. |
| Duty is consequential, not notice-only | **Pass** | `advanceLandEnterpriseNight` books the 20% breach debit and marks the duty breached (once). |
| Same field-year cannot re-enroll for a double payment | **Pass** | Cycle guard rejects with `PRECONDITION_FAILED`. |
| Early-exit economics are sound | **Fail (Critical)** | Day-1 enrollment books the full-year payment; immediate termination returns only 20%, netting 80% while the field is freed and the day-120 duty never falls due. |
| A second season cannot re-enroll same acres for a double payment | **Pass (intended annual renewal)** | `expiresYearIndex` sweep frees the field at the new year; a new enrollment is a new annual term. |
| Duty deadline edge | **Fail (Low)** | A duty whose due day is computed as 365 can escape breach because expiry is swept before the breach loop (CE-09). |
| Single published clawback share | **Fail (Low)** | A duty breach followed by early exit debits 20% twice (no cumulative cap; cycle records only the exit clawback) (CE-10). |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `terminate_land_enterprise` wired through registry | Present | source-verified |
| Clawback share = 0.2, applied to `annualPaymentCents` | Present | source-verified |
| Ledger cash floor / AP remainder | Present | source-verified |
| Duty breach ledger debit at Night | Present | source-verified |
| Night caller present in event system | `events.ts:1234` | source-verified |
| Same-year cycle guard | Present | source-verified |
| Same-year re-enroll after terminate refused | `tests/unit/engine/land-enterprises.test.ts:150-188` | committed-artifact |
| Later-year re-enroll allowed | `tests/unit/engine/land-enterprises.test.ts:190-215` | committed-artifact |
| Duty breach clawback once | `tests/unit/engine/v3-owned-fixes.test.ts:160-185` | committed-artifact |
| Economic exploit arithmetic | Source-derived: 40 ac on day 1 → 260,000 c paid; immediate exit → 52,000 c back; net +208,000 c, field free, duty avoided | source-verified (arithmetic) |
| Runtime exit/clawback probe | **Not run** | — |

## Findings raised

- **CE-01 (Critical)** — enroll→terminate mints 80% of the prorated annual payment per field-year.
- **CE-09 (Low)** — day-365 duty can escape breach at year rollover.
- **CE-10 (Low)** — duty-breach clawback and early-exit clawback stack to 40% with no cumulative cap.

**Post-implementation note (2027-01-01):** Stage verdict is now **Pass**. Early exit claws back the unearned share of the prorated payment (floored at `EARLY_EXIT_CLAWBACK_SHARE`), duty breaches are consequential, a day-365 duty still breaches (duties are evaluated before the expiry sweep), and a duty-breach debit is netted out of the exit clawback so one enrollment is never debited past `max(published share, unearned rent)` (CE-01, CE-09, CE-10 closed). Evidence: `tests/unit/engine/v6-conservation-lease-fixes.test.ts` (CF-02, CF-04, CF-09) and the probe's terminate/re-enroll stages.
