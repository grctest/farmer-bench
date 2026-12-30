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
