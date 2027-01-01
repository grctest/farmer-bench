# Findings and fixes

Severity-ranked defects for the certification-premium lens, re-derived on 2026-12-29 from the
current tree. Every finding cites a live-caller chain (`source-verified`) or a fixed-seed
`--seed 1` dispatcher probe (`runtime-probed`, see
[probes/probe-certification-premium-season.ts](probes/probe-certification-premium-season.ts)).

---

## F1 — HIGH — Field-scoped certification records cannot be corroborated, so the crop premium is unreachable

- **Where:**
  - `src/farmbench/engine/certifications.ts:557` `certificationEvidenceCorroborated` requires
    `order.status === 'complete' && order.dueDay === evidence.day && order.dueYearIndex === evidence.yearIndex`.
  - `src/farmbench/tools/registry-work-orders.ts:1311` (`createWorkOrder({...})`) never passes
    `dueDay`/`dueYearIndex`.
  - `src/farmbench/engine/scheduler/work-orders.ts:662` defaults `dueDay: input.dueDay ?? null`.
  - No other public work-order creator sets `dueDay` (repo grep: `createWorkOrder` only at
    `registry-work-orders.ts:1311`, `scheduler.ts:851,987`, `herd-work.ts:342`,
    `animal-enterprises.ts:873`, `automation.ts:712` — none supply it).
- **Live chain:** `log_certification_record` → `certificationEvidenceCorroborated` →
  `state.workOrders.some(order => … dueDay === evidence.day)`.
- **Probe (seed 1):** `CERT_FIELD_RECORD`:
  - completed plant work order `WO-001` has `dueDay: null`;
  - `log_certification_record { fieldId: 'F-001', day: … }` →
    `VALIDATION_ERROR` "evidence must reference completed field/herd work on or before the
    declared day";
  - with no usable field record the claim stays `recordsComplete: false`, so
    `certificationPremiumPct(..., requireRecords: true)` is 0 and the next sale pays base 385c
    and `resolveCertificationSale` records the audit → suspension + 50,000c fine
    (arm `CERT_NO_RECORDS`).
  - Counter-example: `CERT_PAID_HERD` files two records against `herdId: 'H-001'` after two
    `manage_livestock action=tag_id` procedures (herd procedures carry
    `yearIndex`/`day`, `routine-husbandry.ts:295–300`) and then `recordsComplete: true` and the
    9% premium pays. So the only corroborating evidence path is an unrelated herd procedure.
- **Impact:** on a crop-only farm the `organic_transitional` / `local_csa` / `pollinator`
  premium is permanently unreachable and the claim is exposed to an audit suspension. On a mixed
  farm, crop records are satisfied by filing livestock procedures.
- **Fix (root cause):** make the evidence authority derive the work day from the same work
  record. In `certificationEvidenceCorroborated` accept a completed order when either
  `order.dueDay === evidence.day` or, when `order.dueDay === null`, the completion date derived
  from `order.lastProgressTick` (`clockAtTick`) matches `evidence.day`/`yearIndex`; alternatively
  populate `dueDay`/`dueYearIndex` at `createWorkOrder` from the order's planned/created date.
  Add a regression test: plant completes → `log_certification_record` accepted → two records →
  `certificationRecordsComplete` true.

## F2 — HIGH — `buildObservation` drops certification status and never publishes premium channels

- **Where:**
  - `src/farmbench/engine/observe-views-slices.ts:116` `SALES_SLICE_CHAR_BUDGET = 900`.
  - `:119–137` `SALES_SLICE_PRUNE_ORDER` puts `credentials` **last** (first to be deleted).
  - `src/farmbench/engine/observe-views.ts:2529` is where `slices.credentials` (certifications +
    availablePrograms) is assembled, and it is always deleted once `saleableLots`/`elevator`
    exist.
  - `src/farmbench/engine/observe.ts:6413` maps `catalogues.channels` to only
    `{id, name, channelType, cropIds}` — no `requires_certification`.
- **Probe (seed 1):** every arm, before and after enrolment:
  `sales` keys `["saleableLots","gradeDiscountLadder","assetSales","elevator"]`,
  `credentialsPresent: false`, `certificationsInObservation: null`,
  `availableProgramsInObservation: null`, `channelCataloguePublishesRequiresCertification: false`.
- **Impact:** the "no-hidden-state" observation cannot answer "am I certified?", "how far into
  the transition?", or "which channel carries a certification premium?". The agent must know to
  call `get_certifications` and `get_market_channels`.
- **Fix:**
  1. Add `'credentials'` to `SALES_SLICE_FLOOR` (`observe-views-slices.ts:153`) and emit a
     bounded compact credentials row (application id, certificationId, status,
     transitionDaysRemaining, premiumPct, recordsComplete/expectedRecords) rather than the whole
     catalogue.
  2. In `observe.ts:6413` publish `requiresCertification: channel.requires_certification ?? null`
     and, when requested, the `gateSatisfied` flag from `quotes.ts:338–356`.

## F3 — MEDIUM — A clean audit is never recorded; `lastAuditPassed` is unreachable except via reinstatement

- **Where:** `src/farmbench/engine/certifications.ts:839` `auditCertificationsNight`:
  `if (certificationRecordsComplete(...)) continue;`; `:1249` `resolveCertificationSale` same
  skip; `reinstateCertification` (`:1068`) is the only writer of `lastAuditPassed: true`.
- **Probe (seed 1):** `CERT_PAID_HERD` ends with `lastAuditYearIndex` / `lastAuditPassed`
  absent and `recordsComplete: true`; `get_certifications` never reports a passed audit.
- **Impact:** the prompt assumes the farmer "passes audits"; in the current engine the audit
  only ever fires as a punishment for incomplete records. There is no observable audit outcome
  for a compliant claim.
- **Fix:** when `certificationRecordsComplete` and the seeded draw fires, persist
  `lastAuditYearIndex` and `lastAuditPassed: true` (and expose `auditOutcome: 'passed'` from
  `get_certifications`). Keep the suspended/`false` branch as-is.

## F4 — MEDIUM — `get_certifications` reports `expectedRecords: 0` for a suspended claim

- **Where:** `src/farmbench/engine/certifications.ts:361` `certificationExpectedRecords`
  returns 0 unless `certificationStatus(...) === 'certified'`.
- **Probe (seed 1):** every suspended arm returns
  `recordCount: 0, expectedRecords: 0, recordsComplete: false`, even though the claim still needs
  the definition's `annual_record_requirement` records to become clean.
- **Impact:** the agent is told it owes nothing and cannot quantify the remedy.
- **Fix:** compute expected records from `startedAt` to the current year regardless of status
  (or at least for `suspended`); leave `recordsComplete` false.

## F5 — MEDIUM — Sale paths bypass `certificationsWithTransitional`

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:384`,
  `src/farmbench/tools/registry/market-channels.ts:1264`,
  `src/farmbench/tools/registry/logistics.ts:1991`,
  `src/farmbench/tools/registry/markets-specialty.ts:1906` all pass
  `context?.catalog?.certifications.certifications ?? []` directly.
- **Live chain:** `resolveCertificationSale` → `activeCertifications` looks up
  `definition.id` in the passed list. The helper `certificationsWithTransitional` is used by
  application, reinstatement, livestock and the Night audit, but not these four crop sale paths.
- **Impact:** today `catalog/data/certifications/certifications.json` contains
  `organic_transitional`, so the probe passes. A catalog without that row would make
  `get_certifications` advertise the program while `sell_spot` pays 0.
- **Fix:** wrap definitions with `certificationsWithTransitional(...)` in all four handlers (as
  `markets.ts:1316,2338` already does).

## F6 — LOW — A failed audit produces no `notice` and no observation alert

- **Where:** `src/farmbench/engine/certifications.ts:839` calls only `recordViolation` on a
  suspension (plus `settleCertificationFraudFines`); `observe-alerts.ts` has
  `certification:<id>:expiry` and `:reinstatement` deadlines but no suspension/fraud alert.
- **Probe (seed 1):** in `CERT_NO_RECORDS`, `CERT_FIELD_RECORD`, `LOCAL_CSA_FAIL`,
  `get_observation.alerts` filtered on `/certif|audit|suspens/i` is `[]` after the suspension and
  50,000c fine.
- **Impact:** an agent watching the observation has no signal that its certificate was revoked;
  it must query `get_certifications` or `get_nmp_status`.
- **Fix:** append a `NOTICE-CERT-SUSPENDED-<app>` notice in `auditCertificationsNight` (with
  `enablingTool: 'reinstate_certification'`) and add a matching `certification_suspended` alert.

## F7 — LOW — Certification test drift (3 failing unit tests)

- **Where:** `tests/unit/admin-fixes-certification.test.ts` — current tree fails:
  - `C-04 — a field-history entry on the declared year corroborates the record`
    (expects a dated `fieldHistory` entry to corroborate; current `certificationEvidenceCorroborated`
    only accepts work orders with matching `dueDay`);
  - `C-05 — apply and record schemas expose the exact keys their handlers read`;
  - `C-08/C-09/C-10/C-11 — the outlet gate compares the declared certification value`
    (`prorationBasis` no longer contains "enrolled acres").
- **Fix:** align the tests with the intended evidence rule after F1 is fixed (restore field-history
  corroboration or update the test), and update the schema/proration assertions.

## F8 — INFO — Certification status has no buyer/neighbour standing effect

- **Where:** repo grep finds no `certification` / `local_csa` reference in
  `src/farmbench/engine/community.ts`, `buyer-standing.ts`, `reputation.ts`,
  `direct-channels.ts` or `scoring.ts` standing paths.
- **Impact:** the community-welfare promise of "standing effects tied to certification status" is
  not modelled; certification value flows only through sale price, cash and the NAV
  `certificationNavCents` line. This is a documented gap rather than a bug to patch blind — add
  only if the design wants it.
- **Fix (optional):** add a bounded `buyerStanding` delta on `certified` sale settlement or
  `local_csa` channel delivery, mirroring `recordSaleReputation`.

---

## Severity summary

| ID | Severity | Title |
|---|---|---|
| F1 | HIGH | Field record evidence unreachable → crop premium unreachable |
| F2 | HIGH | Observation prunes certification status and omits premium channels |
| F3 | MEDIUM | Clean audit never recorded (`lastAuditPassed` unreachable) |
| F4 | MEDIUM | `expectedRecords: 0` on suspended claims |
| F5 | MEDIUM | Sale paths bypass `certificationsWithTransitional` |
| F6 | LOW | Failed audit has no notice / observation alert |
| F7 | LOW | 3 failing certification unit tests |
| F8 | INFO | No certification→standing effect |

---

## Implementation status

Re-verified against the current tree after implementing the fixes. All findings are resolved;
two are "no code change" because the tree had already wired the behaviour or the design has no
standing contract to enforce. Verification commands and probe evidence are in
[verification.md](verification.md); regression tests live in
`tests/unit/sales-readiness-certification-premium.test.ts`.

### F1 — HIGH — IMPLEMENTED AND VERIFIED

- **Files/symbols:** `src/farmbench/engine/certifications.ts` —
  `certificationEvidenceCorroborated` and new private
  `certificationWorkOrderCompletedDay`; imports `clockAtTick`.
- **Change:** a completed work order now corroborates a dated field record when either the
  planned `dueDay`/`dueYearIndex` or, when `dueDay` is null, the completion day derived from
  `lastProgressTick` (falling back to `startedTick`/`createdTick`) falls on or before the
  evidence day in the same crop year. A future work date is still refused.
- **Tests:** `tests/unit/sales-readiness-certification-premium.test.ts` — F1 tests (engine
  corroboration and `log_certification_record` end-to-end) plus `C-04` in
  `tests/unit/admin-fixes-certification.test.ts`.
- **Probe:** `CERT_FIELD_RECORD` now returns `fieldRecordAttempt.code: "OK"` with
  `evidenceFiled: true` instead of `VALIDATION_ERROR`.
- **Intentional behaviour change:** field records no longer require a planned due date that no
  public work-order creator supplies.

### F2 — HIGH — IMPLEMENTED AND VERIFIED

- **Files/symbols:** `src/farmbench/engine/observe-views-slices.ts` — `SALES_SLICE_FLOOR`,
  `boundSalesSlices`; `src/farmbench/engine/observe.ts` — `catalogues.channels` mapping and its
  row type.
- **Change:** `credentials` joined `SALES_SLICE_FLOOR` so certification status/transition/premium
  survives the sales character budget; when the budget is exceeded the catalog-wide
  `availablePrograms` copy is dropped first (it is re-published by `get_certifications`), never
  the enrolled certification rows. Channel catalogue rows now publish
  `requiresCertification` (`channel.requires_certification ?? null`).
- **Tests:** F2 test asserts the observation carries `credentials.certifications` under the
  budget and that `food_hub.requiresCertification === 'local_csa'` while the spot channel is
  `null`. `tests/unit/engine/p0-observation-exposure.test.ts` bounded/sales tests pass.
- **Probe:** `CERT_PAID_HERD` and `CERT_FIELD_RECORD` now report `credentialsPresent: true`,
  `certificationsInObservation: 1`, and `channelCataloguePublishesRequiresCertification: true`.
- **Intentional behaviour change:** the observation always carries the seller's own certification
  standing; the full catalog program list remains on `get_certifications`.

### F3 — MEDIUM — IMPLEMENTED AND VERIFIED

- **Files/symbols:** `src/farmbench/engine/certifications.ts` — `auditCertificationsNight`
  (`passedAuditApplicationIds`), `resolveCertificationSale`;
  `src/farmbench/engine/certification-audit.ts` — `withCertificationAuditOutcome`;
  `src/farmbench/tools/registry/certification.ts` — `get_certifications` `auditOutcome`.
- **Change:** a compliant claim whose seeded draw fires is audited and recorded as
  `lastAuditPassed: true` (both on the Night sweep and at a sale attempt); a missed draw stays a
  skip. `get_certifications` publishes `auditOutcome: 'passed' | 'skipped' | 'failed' | null`.
- **Tests:** F3 test in `sales-readiness-certification-premium.test.ts`; the stale
  "complete evidence is not night-audited" assertion in
  `tests/unit/entity-readiness/contractors-certification-auditor.test.ts` was updated to the new
  contract ("complete evidence passes its night audit").
- **Probe:** `CERT_PAID_HERD` ends with `lastAuditPassed: true`, `lastAuditYearIndex: 0`,
  `auditOutcome: "passed"`.
- **Intentional behaviour change:** passing an audit is now a reachable, recorded outcome.

### F4 — MEDIUM — IMPLEMENTED AND VERIFIED

- **Files/symbols:** `src/farmbench/engine/certifications.ts` — `certificationExpectedRecords`.
- **Change:** computes expected records from the application start year for every non-expired
  status (certified, applying, suspended) instead of returning 0 unless certified. Expired claims
  still report 0.
- **Tests:** F4 tests (suspended claim returns 2; applying 3-year claim returns 2);
  `tests/unit/crossfixes-observation.test.ts` now observes `expectedRecords: 1` for an applying
  claim (previously failing).
- **Probe:** `CERT_FIELD_RECORD` and `CERT_NO_RECORDS` suspended claims now report
  `expectedRecords: 2`.

### F5 — MEDIUM — ALREADY WIRED (VERIFIED) + REGRESSION TEST

- **Re-check finding:** all four crop sale paths already call `certificationDefinitionsFor`
  (`src/farmbench/tools/registry/certification.ts`), which wraps
  `certificationsWithTransitional`: `markets-tool-sell-spot.ts` (`certificationDefinitionsFor`),
  `market-channels.ts` (`:585`), `logistics.ts` (`:456`, `:2160`) and
  `markets-specialty.ts` (`:947`). `markets.ts` also routes through the same helper. The original
  audit's direct `catalog.certifications.certifications` references no longer exist in those
  handlers.
- **Tests:** F5 regression test asserts `certificationDefinitionsFor` appends
  `organic_transitional` to a catalog that omits it.

### F6 — LOW — IMPLEMENTED AND VERIFIED

- **Files/symbols:** `src/farmbench/engine/certifications.ts` — calls
  `withCertificationSuspendedNotices` from `auditCertificationsNight` and
  `resolveCertificationSale`; `src/farmbench/engine/certification-audit.ts` —
  `withCertificationSuspendedNotices`; `src/farmbench/engine/observe-alerts.ts` —
  `domainObservationAlerts` suspension alert, notice code mapping and high-severity set.
- **Change:** a caught certification failure appends `NOTICE-CERT-SUSPENDED-<n>` with code
  `CERTIFICATION_SUSPENDED` and `enablingTool: 'reinstate_certification'`, and the observation
  publishes a `certification:<applicationId>:suspended` high-severity alert naming
  `reinstate_certification`.
- **Tests:** F6 test asserts both the notice and the observation alert.
- **Probe:** `CERT_NO_RECORDS` and `CERT_FIELD_RECORD` now return the suspension alert in
  `observationAlertsAfter`.

### F7 — LOW — IMPLEMENTED AND VERIFIED

- **Files/symbols:** `tests/unit/admin-fixes-certification.test.ts` — proration-basis assertion.
- **Change:** the stale assertion expecting the old "enrolled acres" basis now asserts the
  current `200 units/acre/year eligibility ledger` basis. Re-checking the tree showed the
  original three failing tests had mostly been updated since the audit; the remaining stale
  assertion was fixed. The suite passes 9/9.

### F8 — INFO — RESOLVED (NO CODE CHANGE)

- **Re-check finding:** no certification linkage exists in `community.ts`, `buyer-standing.ts`,
  `reputation.ts` or `direct-channels.ts`, and the shipped `lat.md` docs do not define a
  certification→standing contract (they promise neighbour standing from complaints and buyer
  standing from delivery/default behaviour only). Certification value flows through sale price,
  cash, the fraud fine and `certificationNavCents`.
- **Decision:** this is an intentional design boundary, not a defect. Adding a new standing
  mechanic would change unrelated settlement economics and is not required by any documented
  contract, so no code change was made.

