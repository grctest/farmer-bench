# Stage 5 — Live path versus advisory

## Scope

Verify `recordCertificationPractice`, `certificationAuditFires`,
`suspendCertification` and `certificationRecordsComplete` are live, seeded and
consequential; a notice-only audit/suspension is a finding. The
`fsaEligibility`/`crpEnrollmentEffects` boundary belongs to the program
prompts and is only spot-checked.

## Stage verdict

**Fully functional** for the four named certification helpers
(source-verified): each has a live caller and a persisted consequence.

## Evidence matrix

| Symbol | Live caller | Consequence | Evidence |
|---|---|---|---|
| `recordCertificationPractice` | `log_certification_record` (tool) | persists dated `records`; increments `recordCount`; flips `recordsComplete` | source-verified |
| `certificationAuditFires` | `certificationAuditDecision`, called by `auditCertificationsNight` (Night) and `resolveCertificationSale` | annual seeded draw; decides suspension/fine | source-verified |
| `suspendCertification` | `auditCertificationsNight` (Night) and `resolveCertificationSale` | writes `status: 'suspended'` + `suspendedUntilDay/YearIndex`; excludes application from `activeCertifications`; blocks the premium | source-verified |
| `certificationRecordsComplete` | `resolveCertificationSale`, `auditCertificationsNight`, `get_certifications`, `buildSalesObservationSlices`, `welfareCertificationView`, `log_certification_record` | gates the premium and the audit skip; surfaces in observation | source-verified |
| `recordWelfareReputation` | `send_to_processing` (`markets.ts`) | moves processor counterparty standing (+/−), read back via `getBuyerStanding` | source-verified |
| `certificationStatusFromState` | observation views (`welfareCertificationView`, `buildSalesObservationSlices`) | derives status without the catalog | source-verified |
| `regulatorStandingView` | `observe-views.ts` (`buildObservation` output) | publishes regulator standing in observation | source-verified |
| `certificationReinstatementFeeCents` / `reinstateCertification` | `reinstate_certification` (`compliance.ts`, order 77.5) | fee posted; suspension cleared; status refreshed | source-verified |
| `certificationLowDriftTicketRecorded` / `certificationHabitatWorkRecorded` / `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | `certificationPracticeReady` (pollinator branch) | state-derived practice gate (not welfare) | source-verified |

## The Night audit path (live, not advisory)

`src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls
`auditCertificationsNight` whenever `extendedSystems.certifications.applications`
is non-empty, passing `certificationsWithTransitional(ctx.certificationDefinitions ?? [])`
and `ctx.seed`. For every active (certified) application with incomplete
records it:

1. checks the once-per-year marker `certification_audited:<id>:<year>`;
2. resolves `certificationAuditDecision` against the seed-coordinate draw and
   persists the fired/skipped outcome;
3. stamps `lastAuditYearIndex` / `lastAuditPassed: false`;
4. on a firing draw, calls `suspendCertification`, `recordViolation({ kind:
   'certification_fraud' })` and `settleCertificationFraudFines` (50,000c per
   caught claim, cash then accounts payable).

This is a state mutation with a fine, a suspension and premium removal — not a
notice.

## What is advisory or incomplete

- `certificationActivationNote` and `seededAuditSchedule` are read-only
  descriptions (correct — they must not leak the audit schedule).
- `recordWelfareReputation` is a real mutation, but it only runs on
  `send_to_processing`; no other welfare interaction (e.g. a welfare record or
  audit) touches processor standing.
- **CER-14**: the `CERTIFICATION_PREMIUM_WITHHELD` notice's mapped enabling
  tool is `apply_certification` (a dead end when already enrolled), so the
  notice's next step is partly advisory.
- Program helpers (`fsaEligibility`, `arcPaymentCents`, `crpEnrollmentEffects`,
  `postFsaArcPlc`) were spot-checked only: they exist and are live
  (`fsaEligibilityForState`, `fsa.ts`, `transfers-night`/`lending-night`,
  `leases.ts`); `allocateExtendedPrograms` is exported advisory with no live
  caller. These are out of scope for this certification audit.
