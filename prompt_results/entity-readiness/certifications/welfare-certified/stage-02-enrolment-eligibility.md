# Stage 2 — Enrolment and eligibility

## Scope

Verify that `apply_certification` gates `welfare_certified` on herd welfare
status, charges the published fee, records dated status once, and posts nothing
on a rejected application.

## Stage verdict

**Partially functional** (source-verified). The state gate, fee posting,
duplicate guard and status write are correct; the caller-chosen acreage that
prices the fee is the open defect (**CER-02**).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Tool exists, order 75, phase `M/A/E`, not read-only, closed schema with aliases (`certification`, `certificationId`, `certification_id`, `program`), `acres` `exclusiveMinimum: 0`, `confirm: boolean` | source-verified | `src/farmbench/tools/registry/certification.ts#apply_certification` |
| Registration is unique (spread once) and provider-visible | source-verified | `src/farmbench/tools/registry.ts` (`certificationToolEntries`) |
| Unknown id → `UNKNOWN_CERTIFICATION`; no state change | source-verified | `apply_certification.invoke` |
| Duplicate non-expired application → `ALREADY_ENROLLED`; no fee posted | source-verified | `apply_certification.invoke` (existing-application guard) |
| Acres > total field acres or ≤ 0 → `VALIDATION_ERROR`; no state change | source-verified | `apply_certification.invoke` |
| `acres` defaults to total field acres (opening farm: 40) | source-verified | `apply_certification.invoke`; `src/farmbench/engine/scenario.ts` (F-001 acres 40) |
| Welfare practice gate: at least one herd and `farmMeetsWelfareStandard(state)` (no herd below the published minimum) | source-verified | `src/farmbench/engine/certifications.ts#certificationPracticeReady`; `#farmMeetsWelfareStandard` in `livestock-welfare.ts` |
| Rejection when gate fails → `FIELD_PRACTICE_INELIGIBLE` with a specific reason string; no state change | source-verified | `certificationPracticeReady` (welfare branch) |
| Fee = `round(fee_cents_per_acre * acres)` (1,500c/acre; 40 acres = 60,000c) | source-verified | `createCertificationApplication` |
| Insufficient cash → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`; no state change | source-verified | `apply_certification.invoke` |
| Success posts one balanced ledger entry (`marketing` debit, `cash` credit) and mirrors `finance.cashCents` | source-verified | `apply_certification.invoke`; `ledger.ts#postLedgerEntry` |
| Success writes one application with `status: 'certified'`, `certifiedAt = clock` (0 transition) | source-verified | `createCertificationApplication` |
| State invariants accept the written application (unique id, finite acres, safe-integer fee, startedAt bounds) | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` |
| Observation reflects `status: 'certified'` immediately | source-verified | `welfareCertificationView`, `buildSalesObservationSlices` (`certificationStatusFromState`) |
| Acres is caller-chosen in `(0, totalAcres]`, so the fee can be under-paid relative to the priced livestock | source-verified | `apply_certification.invoke` — **CER-02** |
| Crop/history gate is intentionally absent for welfare (herd evidence is the commodity) | source-verified | `certificationPracticeReady` comment + handler |
| `certificationExpectedRecords` for a fresh welfare application is 1 | source-verified | `certificationExpectedRecords` |

## Full trace

- **Public tool / schema**: `apply_certification` (`certification.ts`).
- **Availability predicate**: `availableToolsForState` → `toolsForPhase('M'|'A'|'E')`
  includes the tool; no `prerequisite`/`available` predicate.
- **Dispatcher**: phase lock (`M/A/E`), closed schema `validateToolArgs`,
  alias normalization (`certification_id` → `certificationId`).
- **Handler**: `apply_certification.invoke` → `definitionsFrom(context)` →
  `certificationStatus` → `createCertificationApplication` →
  `certificationUnreachableThisRun` (false for welfare) →
  `certificationPracticeReady` → cash check → `postLedgerEntry` → write
  `extendedSystems.certifications`.
- **Scheduler / Night**: none.
- **Persisted state and invariants**: `CertificationApplicationState`
  (`state/compliance-state.ts`); validated by `assertCertifications` at every
  phase boundary.
- **Observation / alert**: `get_certifications` row; `welfareCertification`
  card; `sales.certifications` slice.
- **Ledger / NAV**: marketing expense (fee), cash credit; no NAV asset created
  (sunk cost).

## Reachability of the gate

The canonical opening farm (`buildStartingState`) ships herd `H-001` (layer,
60 head, health 100), which satisfies `farmMeetsWelfareStandard`, so the gate
is passable on day 1 with no extra state. A farm with no herd, or any herd
below the published welfare minimum, is refused.
