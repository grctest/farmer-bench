# Stage 6 — Observation and alerts

**Stage verdict: Partially functional.** Status, crop scope, record completeness and the next
record tool are disclosed, but the certification's own enrolled acres, fee and suspension end
are missing, a suspended application is pointed back at `get_certifications` instead of
`reinstate_certification`, and the compliance requirement row reads the stored status instead
of the derived one. Two deadlines are also misleading (phantom expiry, stale transition).

## What the stage must prove

`get_certifications` and `buildObservation` disclose the certification's current status, due
dates, eligible acres/crops, payment day and next enabling tool.

## Evidence matrix

| Disclosure | Where | Class | Verdict |
|---|---|---|---|
| Current status | `get_certifications` (`certificationStatus`), `salesView` (`certificationStatusFromState`) | source-verified | pass |
| Due dates | `namedDeadlines` transition/reinstatement; `finance#upcomingNamedDeadlines` expiry; `auditSchedule` | source-verified | partial — stale/phantom rows (CER-21, CER-07) |
| Eligible crops | `availablePrograms[].eligibleCrops`, `salesView.credentials[].cropIds` | source-verified | pass |
| Eligible acres | none — no enrolled acres, no eligible acreage, no per-application acres | source-verified | **fail → CER-16** |
| Payment day | no premium payment day exists; premium is paid inside each sale, and no readout states that | source-verified | partial → CER-16 |
| Next enabling tool | `get_certifications.enablingTool`, `salesView.enablingTool` | source-verified | **fail for suspended/expired → CER-16** |
| Status truth | `complianceRequirements` uses stored `application.status` | source-verified | **fail → CER-17** |
| Alerts for suspension | no dedicated suspension notice; violation row + reinstatement deadline | source-verified | partial → CER-17 |
| `get_programs` | exposes FSA/CRP only, no certification state | source-verified | note (CER-16) |

## Full trace

1. **`get_certifications`** (`src/farmbench/tools/registry/certification.ts` lines 390-506;
   read-only, phase `*`, one registry entry). Per program it publishes id, name, category,
   transition years, premium pct, `premiumCarryoverOnly`, fee/acre, audit pct, annual record
   requirement, eligible crops/products and `reachableThisRun`. Per application it publishes
   application id, certification id, name, derived status, days remaining, premium pct,
   `unreachableThisRun`, `recordCount`, `expectedRecords`, `recordsComplete`,
   `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped`, `auditSchedule` and
   `enablingTool`. It does **not** publish `acres`, `feeCents`, `startedAt`, `certifiedAt`,
   `suspendedUntilDay/YearIndex` or `certificationDaysUntilReinstatement`.
2. **`enablingTool` selection.** Lines 486-495: `log_certification_record` only when the
   derived status is `certified` and records are incomplete; otherwise `get_certifications`.
   A suspended application therefore gets `get_certifications`, although
   `reinstate_certification` is the actionable tool. An expired application also gets
   `get_certifications`, although `apply_certification` is the re-enrol path.
3. **`salesView`** (`src/farmbench/engine/observe-views.ts` lines 1622-1659, reached from
   `buildObservation` at 4088/4353). It maps every application to id, certification id,
   name?, status (from `certificationStatusFromState`), recordCount, `expectedRecords`
   (= the definition's raw `annual_record_requirement`, not the cumulative
   `certificationExpectedRecords`), recordsComplete, cropIds, transitionYears,
   auditChancePct, feeCentsPerAcre, premiumPct and enablingTool (same records-only choice).
   No acres, fee paid, suspension end or proration basis. The `credentials` slice appears
   only when at least one of certifications/identity-preserved/chain/apiary is non-empty.
4. **No organic certification card.** `buildObservation` publishes dedicated
   `welfareCertification` and `grassFedCertification` cards (`observe-views.ts`
   `#welfareCertificationView`, `#grassFedCertificationView`) but no organic/transitional
   card; the generic `sales.credentials` entry is the only `buildObservation` surface for
   `organic_transitional`.
5. **Deadlines.** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`:
   - lines 1044-1060: for every non-expired `organic_transitional` application it pushes
     `transition:<id>` kind `transition_completion` at `certifiedAt ?? startedAt`. For a
     zero-transition profile that date is the enrolment day, so the row is due immediately
     and stays forever (it never checks derived status). It special-cases only
     `organic_transitional`; the 3-year `organic` claim gets no transition deadline.
   - lines 772-781: for any application with `suspendedUntilDay` it pushes
     `certification:<id>:reinstatement` kind `certification_reinstatement` at the **current**
     `yearIndex`/`day` with `reinstate_certification`, not at the suspension end.
   `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` lines 307-319 adds
   `certification_expiry:<certificationId>` at `certificationOrdinal(certifiedAt) + 365`
   with `get_certifications` as the enabling tool, although no code ever writes
   `expiresAt` and no renewal action exists (CER-07).
6. **Compliance requirement row.** `src/farmbench/engine/compliance.ts#complianceRequirements`
   lines 972-990 pushes `certification:<id>` with `dueDay = suspendedUntilDay ??
   expiresAt?.day ?? startedAt.day`, `status: application.status` (stored), and
   `enablingTool` chosen from the stored status. After a suspension lapses by clock,
   `certificationStatus` reports `certified` but the stored field stays `suspended`, so
   `get_nmp_status` still says suspended and points at `reinstate_certification`, which
   rejects with "application is not suspended" (CER-17).
7. **Committed artifact.** `docs/reference/tools/certification.json` confirms the read-only
   `get_certifications` provider entry and its description; it is dated evidence for the
   schema, not for the data fields above.
8. **Settlement.** All of these are read paths: no ledger, inventory or NAV mutation. The
   deadlines only annotate.

## Findings

- **CER-16 (Medium):** missing acres/fee/suspension-end/payment-day disclosure and a
  misdirected enabling tool for suspended or expired applications.
- **CER-17 (Medium):** stored status used in the compliance requirement row, contradicting
  derived status and the reinstate tool.
- **CER-21 (Low):** permanent `transition_completion` deadline for a zero-transition claim.
- **CER-07 (Low):** phantom `certification_expiry` deadline with no expiry field or renewal.

Fixes and regression scenarios: `findings-and-fixes.md`.
