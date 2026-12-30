# Stage 2 — Eligibility and enrolment

**Scope.** Verify `fsaEligibility` (called from `src/farmbench/tools/registry/programs.ts`), the AGI ceiling 90,000,000¢ and payment limit 12,500,000¢ gate enrolment, and that a rejected enrolment posts nothing.

**Stage result: Functional with a rejection-code defect** (all gates are live; eligibility failures surface as `PROGRAM_CONFLICT` — FA-04; the payment limit caps settlement rather than gating enrolment — FA-02).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `fsaEligibility` invoked from the registry tool | `src/farmbench/tools/registry/programs.ts` (import, `apply_grant` arc_plc branch) | source-verified | called via `fsaEligibility(...)` at the enrolment gate |
| Shared state-backed gate | `src/farmbench/engine/programs.ts#fsaEligibilityForState` | source-verified | used by `fsaPaymentReadout` and `postFsaArcPlc` too |
| AGI ceiling gate | `#fsaEligibility` → `AGI_CEILING_EXCEEDED` | source-verified | state-derived (`taxLastFiled.incomeCents ?? cashCents`) |
| Base-acre gate | `#fsaEligibility` → `NO_BASE_ACRES` | source-verified | reads `state.programs.baseAcres[cropKey]` |
| Conservation gate | `#fsaEligibility` → `CONSERVATION_NONCOMPLIANCE` | source-verified | `crp_planting` violations block |
| Payment limit | `#FSA_PAYMENT_LIMIT_CENTS` in `arcPaymentCents`/`plcPaymentCents` | source-verified | caps payment, does not gate enrolment |
| Rejection is non-destructive | `apply_grant` returns `{ state }` (unchanged) | source-verified | no mutation on failure |
| Reason code specificity | `apply_grant` mapping | source-verified | collapses to `PROGRAM_CONFLICT` (FA-04) |
| Stacking conflict per crop | `#programStackingAllowed`, `#sameCropElection` | source-verified | ARC vs PLC on same crop rejected; replacing same crop allowed |

## Complete trace

- **Public tool / action:** `apply_grant` (`domain: programs`, `action: 'apply'`, `phase: 'M/A/E'`); program selection `programId: 'arc_plc'`.
- **Schema:** `schemaWithExtraArgs('apply_grant', 'programs', { approved: boolean, strict: boolean })` over the generated key set; `answers` is accepted as a free-form object (`{ not: { type: 'null' } }`) and carries `election` (ARC|PLC), `crop`, optional `filedAcres`. Unknown keys are rejected by the closed schema (`additionalProperties: false`).
- **Registration / availability:** one `programsToolEntries` entry; `phase: 'M/A/E'` (morning/afternoon/evening); no `available` predicate, so reachable whenever the phase allows.
- **Handler:** `programs.ts` `apply_grant.invoke` → `answers.election` normalised upper-case; `crop = fsaCropKey(answers.crop)` restricted to `corn | soybean | winter_wheat`; rejects other crops as validation failure.
- **Engine mutation:** on success, writes/updates `programsState.applications`:
  - replaces any `arc_plc:*:<crop>` entry with `arc_plc:<ARC|PLC>:<crop>`,
  - drops and re-adds `fsa_election_day:<programYearIndex>:<crop>:<clock.day>`,
  - optionally writes `acreage_report:`/`fsa_acreage_day:`/`filed:acreage_report:` (see stage 3).
- **Scheduler/Night caller:** `postFsaArcPlc` re-runs `fsaEligibilityForState` at day 215; an AGI crossing after enrolment withholds payment (a second gate).
- **Persisted state / invariants:** `assertProgramsState` requires unique, non-empty application strings; no invariant validates eligibility at write time (the gate is the handler).
- **Observation / alert:** `get_fsa_payment`/`get_programs` expose `eligible` and `eligibilityReasons`; `apply_grant` rejection returns `reasons` in `data`.
- **Ledger / NAV:** rejected enrolment posts nothing (state identity is preserved); a successful election posts no ledger entry or fee.
- **Evidence class:** `source-verified`; the `fsa-arc-plc-night.test.ts` "rechecks AGI at settlement" test is `committed-artifact` evidence of intended behaviour, not executed here.

## Gate behaviour

`fsaEligibility` (`programs.ts`) returns `{ eligible, reasons }` with reasons fed by:
- `MISSED_ENROLMENT` — `enrolledDay === null || > 30`;
- `MISSING_ACREAGE_REPORT` — `acreageReportDay === null || > 137`;
- `NO_BASE_ACRES` — `baseAcres <= 0`;
- `AGI_CEILING_EXCEEDED` — `adjustedGrossIncomeCents > 90_000_000`;
- `CONSERVATION_NONCOMPLIANCE` — `!conservationCompliant`.

`apply_grant` passes:
- `enrolledDay: signupBasis ? FSA_ENROLMENT_DEADLINE_DAY : (recordedElectionDay ?? clock.day)`,
- `acreageReportDay: (signupBasis && noFiledReport) ? 137 : (reportDay ?? 137)`,
- `adjustedGrossIncomeCents: fsaAdjustedGrossIncomeCents(state)` = `max(0, taxLastFiled.incomeCents ?? cashCents)`.

A state with AGI above 90,000,000¢ is therefore refused at enrolment with `reasons: ['AGI_CEILING_EXCEEDED']` and code `PROGRAM_CONFLICT` (FA-04). The payment limit is not consulted at enrolment; it caps `arcPaymentCents`/`plcPaymentCents` at settlement (FA-02 for the per-crop scope).

## Rejection is non-destructive

Every return in the arc_plc branch on failure returns the original `state` reference (`return { state, code, data }`). Since `invokeTool` compares before/after state hashes, a rejected enrolment leaves `programsState` unchanged and posts no ledger entry.

