# Stage 7 — Observation and alerts

**Scope.** Verify `get_programs` and `buildObservation` disclose eligibility, enrolled acres, report and payment deadlines and the next enabling tool.

**Stage result: Partially functional** — after enrolment the readout is complete and state-derived; before enrolment there is no ARC/PLC disclosure (FA-03), and Night emits a permanent false `PROGRAM_APPLICATION_PENDING` notice (FA-10).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `get_programs` derives eligibility, reasons, base acres, filed acreage, payment, deadlines | `src/farmbench/tools/registry/observe.ts` (`get_programs`) → `fsaEligibilityForState`, `fsaPaymentReadout`, `filedAcreageFor` | source-verified | present once elected |
| `get_programs` publishes next enabling tools | `get_programs` `enablingTools: ['apply_grant','file_acreage_report','close_program_documents']` | source-verified | present once elected |
| Deadlines (`fsa_election`, `fsa_acreage_report`, `fsa_payment`) | `get_programs` → `deadlines` array with `dueDay`, `enablingTool` | source-verified | present once elected |
| Pre-enrolment disclosure | `get_programs` builds `fsaPrograms` only from `applications` with `arc_plc:` prefix | source-verified | **absent (FA-03)** |
| `buildObservation` program hints | `observe-views.ts` (`programHints`) → `enablingTool: get_programs` (or `enroll_crp`) | source-verified | only when `applications` non-empty |
| Observation deadline feed | `observe-alerts.ts` gated on `apps.some(startsWith('arc_plc:'))` | source-verified | only when enrolled |
| Notice → enabling tool map | `observe-alerts.ts` (`FSA_PAYMENT → get_fsa_payment`, `ACREAGE_SPOT_CHECK_FAILED → get_fsa_payment`) | source-verified | present |
| Missing programme documents disclosed | `get_programs` adds `MISSING_PROGRAM_DOCUMENTS` to `eligibilityReasons` | source-verified | present |
| Paid status derived | none (only raw `applications` list contains `fsa_paid:`) | source-verified | no derived `paid` field |
| Pending-application alert | `finance/compliance-night.ts#statusNoticesNight` | source-verified | **nightly false positive (FA-10)** |

## Complete trace

- **Public tool:** `get_programs` (`domain: observe`, `action: 'get_programs'`, `phase: '*'`, no availability predicate). Returns `{...programsState, programs:[{programId:'arc_plc', crop, eligible, eligibilityReasons, baseAcres, filedAcreage, payment, deadlines, signupWindow, enablingTools}]}` for each elected crop, plus a CRP block when CRP parcels exist.
- **Engine/read functions:** `fsaEligibilityForState` (shared gate), `fsaPaymentReadout` (same evidence and reference tables as settlement; `payable:false` semantics live in `get_fsa_payment`), `filedAcreageFor`, `fsaProgramYearIndexFor`, `fsaSignupOpen`, `fsaElectionDeadlineFor`.
- **`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`):** the derived `programHints` slice (from `observe-views.ts`) maps each application entry to `enablingTool` (`get_programs`, or `enroll_crp` for `crp:`); the `deadlines` list is assembled from `observe-alerts.ts` and merges into `buildObservation.alerts`; the observation also carries the raw `programsState` applications.
- **Alerts/deadlines:** when an `arc_plc:` election exists, `observe-alerts.ts` pushes `fsa:election` (due `fsaElectionDeadlineFor(day)` → `apply_grant`), `fsa:election_basis` (30), `fsa:acreage_report` (137 → `file_acreage_report`) and `fsa:payment` (215 → `get_fsa_payment`), all year-scoped.
- **Persisted state / invariants:** read-only; validates through `assertProgramsState` on state construction.
- **Ledger / NAV:** none.
- **Evidence class:** `source-verified`.

## Gaps

1. **Pre-enrolment silence (FA-03).** A fresh agent's `get_programs` has no `arc_plc` entry, `buildObservation` has no `programHints`, and the deadline feed has no `fsa:election` — the eligibility rules, the 137 deadline and the `apply_grant` enabling tool are all invisible until after the agent already discovered `apply_grant` itself.
2. **Numeric terms missing (FA-08).** No readout exposes AGI ceiling / payment limit / base-acre factor.
3. **Nightly false pending notice (FA-10).** `statusNoticesNight` treats the never-removed `arc_plc:<Election>:<crop>` entry as "pending review" on every Night, with a day-scoped id and no enabling tool. The alert survives document closure, payment and year change.
4. **No derived paid flag.** `get_programs` exposes `fsa_paid:` only inside the raw `applications` list; there is no `paid`/`paymentPosted` field on the per-crop readout, so an agent must parse state strings to confirm settlement.

`enrolled acres` are represented by `baseAcres` (the program's payment basis) and `filedAcreage`; ARC/PLC is base-acre based rather than acreage-enrolment based, so no separate "enrolled acres" field exists.

