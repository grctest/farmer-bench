# Stage 6 — Observation and alerts

Scope: status tools and `buildObservation` disclose current status, due dates,
eligible acres/crops, payment day and the next enabling tool.

## Outcome

**Mostly present; two disclosure gaps.** Status, transition dates, days
remaining, audit probability, record requirement, eligible crops and (for
unreachable programs) the carryover-only flag are all published. Enrolled acres,
the fee paid and the premium-eligible unit cap are not published (CER-09), and
the observation's next-tool hint is misleading for an applying `organic`
application (CER-08).

## Evidence matrix

| Surface | Disclosed fields | Source |
|---|---|---|
| `get_certifications` | `availablePrograms`: id, name, category, transitionYears, premiumPct, premiumCarryoverOnly, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, eligibleCrops, eligibleProducts, reachableThisRun. `certifications`: status, daysRemaining, premiumPct, unreachableThisRun, recordCount, expectedRecords, recordsComplete, lastAuditYearIndex, lastAuditPassed, lastAuditSkipped, auditSchedule, enablingTool | `src/farmbench/tools/registry/certification.ts:383–490` |
| `buildObservation` → `sales.credentials` | `availablePrograms` (same catalog rows) and `certifications`: status, recordCount, expectedRecords, recordsComplete, cropIds, transitionYears, auditChancePct, transitionStartedYearIndex/Day, transitionCertifiedYearIndex/Day, transitionDaysRemaining, feeCentsPerAcre, premiumPct, enablingTool | `src/farmbench/engine/observe-views.ts:2382–2465`; published at `observe.ts:6014` |
| Deadlines / alerts | `certification_expiry` for any `expiresAt`; `certification_reinstatement` for `suspendedUntilDay` (enabling `reinstate_certification`); `transition_completion` only for `organic_transitional` | `src/farmbench/engine/observe-alerts.ts:960–986`, `:1275–1290` |
| Compliance requirements | `certification:<id>` row with `status = application.status`, `dueDay = suspendedUntilDay ?? expiresAt?.day ?? startedAt.day`, enabling tool `reinstate_certification` / `log_certification_record` / `apply_certification` | `src/farmbench/engine/compliance.ts:1030–1050` (via `get_nmp_status`) |
| “Payment day” | none for `organic`: no government payment exists; the premium is a sale-time multiplier | n/a |
| Eligible acres | not published anywhere | — |
| Evidence class | `source-verified` | |

## Trace detail

1. **Status.** `get_certifications` derives status with `certificationStatus`; the
   observation uses `certificationStatusFromState`, which reads the persisted
   `certifiedAt`/`expiresAt`/suspension bounds. Both show `applying` for organic
   in year 0 and `unreachableThisRun: true` / `premiumCarryoverOnly: true`.
2. **Due dates.** The observation exposes `transitionCertifiedYearIndex` and
   `transitionCertifiedDay` plus `transitionDaysRemaining`, so an agent can see
   that the earliest certification date lies past the 365-day horizon (e.g. day
   1 of year 3). `certificationDaysRemaining` returns ≥731 on day 365 for an
   application started on day 1.
3. **Eligible crops.** Both views publish `eligibleCrops` filtered through
   `certificationCoversCrop` (the 15 organic crops) and `eligibleProducts: []`.
4. **Alerts.** The alert builder creates `certification_expiry` only when an
   application has an `expiresAt` (organic never gets one), a
   `certification_reinstatement` deadline when suspended, and a
   `transition_completion` deadline only for `organic_transitional`. Organic has
   no in-run deadline alert; this is consistent with the transition finishing
   outside the horizon.
5. **Next enabling tool (CER-08).** `sales.credentials.certifications[].enablingTool`
   is `recordsComplete ? 'get_certifications' : 'log_certification_record'`. For
   an applying organic application `recordsComplete` is permanently false in
   year 0, so observation tells the agent to call `log_certification_record`,
   while `get_certifications` tells it `get_certifications` and the compliance
   requirement row says `apply_certification`. All three disagree for the same
   state.
6. **Enrolled acres and cap (CER-09).** Neither status view includes
   `application.acres`, the fee actually paid, or the
   `cert_premium_units:<app>:<year>` consumption. An agent cannot reconcile the
   premium it will receive against the 200-units/acre/year cap.

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | Read tools registered and phase `*` |
| Reachable | **Pass** | Observation always carries the credentials slice once any catalog program exists (`availablePrograms.length > 0`) |
| Executed | **Pass** | Derived from persisted state, no caller input |
| Effective | **Partial** | Status/terms are accurate; enrolled acres and cap are missing |
| Observable / recoverable | **Partial** | Status and transition dates are visible; next-tool hint is wrong for applying organic |
| Settled / durable | n/a | — |
| Repeatable | **Pass** | Observation is side-effect free |

## Findings

- **CER-08 (Low)** — conflicting next-tool hints for an applying `organic`
  application (`enablingTool` in observation vs `get_certifications` vs
  `complianceRequirements`).
- **CER-09 (Low)** — no view discloses enrolled acres, fee paid, or the
  premium-eligible unit cap/consumption.

