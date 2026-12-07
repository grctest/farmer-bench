# Findings and fixes - `eqip`

No runtime probe. All findings source-verified.

## EQ-01 - The 50% share is applied to a fabricated per-acre cost, not real practice cost

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:563-570`; `src/farmbench/engine/programs.ts#extendedProgramPaymentCents` (`:631-646`); `ExtendedProgramApplication.stateBoundCostCents` (`:502-518`)
- **Why it matters**: for `eqip`, `eligibleCostCents = round(acres × definition.rateCentsPerAcre)` - the same number as the per-acre cap - and the caller's `eligibleCostCents` is ignored and echoed as `ignoredArgs`. `stateBoundCostCents` is never supplied by the tool. The advertised "EQIP pays 50% of eligible cost capped at the per-acre rate" therefore degenerates to a flat `acres × rate × 50%` payment that is independent of actual practice cost. This is materially misleading and overpays cheap practices / underpays expensive ones.
- **Exact fix**: derive `stateBoundCostCents` from persisted practice cost (e.g. completed work-order charges or a catalog practice-cost table) and pass it into `evaluateExtendedProgram`; keep the per-acre cap. If no state cost exists, reject with `PRACTICE_COST_UNRECORDED` instead of synthesizing it from the cap.
- **Regression scenarios**:
  - Positive: a practice whose recorded cost is 1,000 c/acre pays 500 c/acre (50%), not 1,900.
  - Negative: a practice with no recorded cost is rejected, and the cap still limits an expensive practice to `acres × 3800`.

## EQ-02 - Payment lag is the band minimum, not the calibrated midpoint

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:141`; `src/farmbench/engine/calibrated-finance.ts:339-344`, `:355-356`
- **Why it matters**: the definition uses `CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays` (60), while the published helper `eqipReimbursementLagDays()` returns the midpoint (90). The tool pays 30 days earlier than the calibrated band implies, and the two authorities disagree - exactly the "divergence between tool rate and calibrated band" the prompt says must be a finding rather than a silent reconciliation.
- **Exact fix**: set `paymentLagDays: eqipReimbursementLagDays()` in `COST_SHARE_DEFINITIONS.eqip`.
- **Regression scenarios**:
  - Positive: `apply_grant` returns `reimbursementLagDays: 90` and `dueDay = applicationDay + 90`.
  - Negative: a caller-provided lag is ignored.

## EQ-03 - Preapproval is year-only and `practiceStarted` is farm-wide

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts#eqipPreapprovalKey` (`:202-205`), `:571-577`
- **Why it matters**: one `eqip_preapproval:<year>` record authorizes every field and practice, and `practiceStarted` is true if *any* work order is complete, so an unrelated harvest can trigger `PRACTICE_BEFORE_APPROVAL`. Both directions are wrong: the gate is too permissive for the practice it approves and too strict for unrelated work.
- **Exact fix**: key preapproval by `year:fieldId:practice`, and derive `practiceStarted` from completed work orders whose practice/field matches the EQIP application (or from the specific conservation work order).
- **Regression scenarios**:
  - Positive: a completed non-EQIP work order does not block an EQIP application.
  - Negative: EQIP work started on field F before preapproval for F is `PRACTICE_BEFORE_APPROVAL`.

## EQ-04 - A second EQIP application in the same year self-conflicts

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/programs.ts#programStackingConflict` (`:82`), consulted at `src/farmbench/tools/registry/programs.ts:545-556`
- **Why it matters**: `leftProgramId === rightProgramId` returns true, and after the first approved application `programsState.applications` contains `eqip`, so a second legitimate field's EQIP application is rejected with `PROGRAM_CONFLICT`. The "repeatable and economical" gate fails for multi-field conservation work.
- **Exact fix**: track EQIP applications per field/practice (e.g. `eqip:<fieldId>:<practice>:<year>`) and exclude EQIP's own prior entries from its stacking set, as the ARC/PLC branch does for same-crop elections (`programs.ts:812-828`).
- **Regression scenarios**:
  - Positive: EQIP on field F then field G in the same year -> both `OK` up to the pool.
  - Negative: the same field/practice twice -> `PROGRAM_CONFLICT` or `ALREADY_APPLIED`.

## EQ-05 - `advertisedPaymentCents` is the pre-share cap

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:683-687`
- **Why it matters**: the field is `acres × rate` (the cap), while the actual payment is half of that; an agent reading the name could over-plan cash. `paymentBasis` explains the formula but the field name is misleading.
- **Exact fix**: rename to `preShareCapCents` (or return the actual `paymentCents` only).
- **Regression scenarios**:
  - Positive: the response exposes `paymentCents` and a clearly named cap.
  - Negative: no field equals the cap under a payment-like name.

## EQ-06 - `allocateExtendedPrograms` is published but unwired

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/programs.ts#allocateExtendedPrograms` (`:649-696`)
- **Why it matters**: the helper that allocates applications in stable order and exhausts pools has no caller in `src` (grep: only its definition), while the live path re-implements `min(requested, poolRemaining)` inline (`:583-627`). Two allocation authorities can drift.
- **Exact fix**: route the live `apply_grant` cost-share payment through `allocateExtendedPrograms`, or mark the helper advisory and delete the duplicate inline math.
- **Regression scenarios**:
  - Positive: a single application returns the same payment from both paths.
  - Negative: an over-pool application is truncated identically by both.

## EQ-07 - Conservation gate covers only `crp_planting` violations

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:578-582`
- **Why it matters**: EQIP's conservation eligibility is reduced to one violation kind, so other persisted compliance violations do not block it. This is a partial compliance gate and may understate the program's real eligibility rules.
- **Exact fix**: derive `conservationCompliant` from the same conservation authority the FSA path uses (`engine/programs.ts#fsaEligibility` conservation check) rather than a single kind.
- **Regression scenarios**:
  - Positive: a wetland violation blocks EQIP with `CONSERVATION_NONCOMPLIANCE`.
  - Negative: a clean farm is unaffected.
