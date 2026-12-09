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
- **Enhancement disposition**: Confirmed - `isEqip` forces
  `eligibleCostCents = round(acres × definition.rateCentsPerAcre)` (`programs.ts:563-570`),
  `stateBoundCostCents` is never supplied, and `extendedProgramPaymentCents` falls back to
  `eligibleCostCents` (`engine/programs.ts:631-646`); the caller value is echoed in
  `ignoredArgs` (`programs.ts:557-562`, `:690-692`) (source-verified). Improved fix:
  `stateBoundCostCents` needs a field/practice identity to price real cost - see NEW-01;
  apply that first.

## EQ-02 - Payment lag is the band minimum, not the calibrated midpoint

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:141`; `src/farmbench/engine/calibrated-finance.ts:339-344`, `:355-356`
- **Why it matters**: the definition uses `CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays` (60), while the published helper `eqipReimbursementLagDays()` returns the midpoint (90). The tool pays 30 days earlier than the calibrated band implies, and the two authorities disagree - exactly the "divergence between tool rate and calibrated band" the prompt says must be a finding rather than a silent reconciliation.
- **Exact fix**: set `paymentLagDays: eqipReimbursementLagDays()` in `COST_SHARE_DEFINITIONS.eqip`.
- **Regression scenarios**:
  - Positive: `apply_grant` returns `reimbursementLagDays: 90` and `dueDay = applicationDay + 90`.
  - Negative: a caller-provided lag is ignored.
- **Enhancement disposition**: Confirmed - `paymentLagDays: CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays`
  (60) at `programs.ts:141`, while `eqipReimbursementLagDays()` returns the midpoint of
  60..120 = 90 (`calibrated-finance.ts:339-344`, `:355-356`) (source-verified). The fix as
  written is valid: `paymentLagDays: eqipReimbursementLagDays()`.

## EQ-03 - Preapproval is year-only and `practiceStarted` is farm-wide

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts#eqipPreapprovalKey` (`:202-205`), `:571-577`
- **Why it matters**: one `eqip_preapproval:<year>` record authorizes every field and practice, and `practiceStarted` is true if *any* work order is complete, so an unrelated harvest can trigger `PRACTICE_BEFORE_APPROVAL`. Both directions are wrong: the gate is too permissive for the practice it approves and too strict for unrelated work.
- **Exact fix**: key preapproval by `year:fieldId:practice`, and derive `practiceStarted` from completed work orders whose practice/field matches the EQIP application (or from the specific conservation work order).
- **Regression scenarios**:
  - Positive: a completed non-EQIP work order does not block an EQIP application.
  - Negative: EQIP work started on field F before preapproval for F is `PRACTICE_BEFORE_APPROVAL`.
- **Enhancement disposition**: Confirmed - `eqipPreapprovalKey(yearIndex)` is
  `eqip_preapproval:<year>` (`programs.ts:202-205`, used `:571-573`, `:958`), and
  `practiceStarted = state.workOrders.some((order) => order.status === 'complete')`
  (`:574-577`) (source-verified). Note the application never reads `fieldId`, so the
  preapproval is the only field-ish control - see NEW-01.

## EQ-04 - A second EQIP application in the same year self-conflicts

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/programs.ts#programStackingConflict` (`:82`), consulted at `src/farmbench/tools/registry/programs.ts:545-556`
- **Why it matters**: `leftProgramId === rightProgramId` returns true, and after the first approved application `programsState.applications` contains `eqip`, so a second legitimate field's EQIP application is rejected with `PROGRAM_CONFLICT`. The "repeatable and economical" gate fails for multi-field conservation work.
- **Exact fix**: track EQIP applications per field/practice (e.g. `eqip:<fieldId>:<practice>:<year>`) and exclude EQIP's own prior entries from its stacking set, as the ARC/PLC branch does for same-crop elections (`programs.ts:812-828`).
- **Regression scenarios**:
  - Positive: EQIP on field F then field G in the same year -> both `OK` up to the pool.
  - Negative: the same field/practice twice -> `PROGRAM_CONFLICT` or `ALREADY_APPLIED`.
- **Enhancement disposition**: Confirmed - `programStackingConflict` returns true when
  `leftProgramId === rightProgramId` (`engine/programs.ts:82`), and the first approved
  application appends `programId` (`programs.ts:664`), consulted at `:545-556`
  (source-verified). Caveat on the fix: because EQIP is not field-bound (NEW-01), keying
  applications per field would multiply an overclaim; land NEW-01 first, then this.

## EQ-05 - `advertisedPaymentCents` is the pre-share cap

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:683-687`
- **Why it matters**: the field is `acres × rate` (the cap), while the actual payment is half of that; an agent reading the name could over-plan cash. `paymentBasis` explains the formula but the field name is misleading.
- **Exact fix**: rename to `preShareCapCents` (or return the actual `paymentCents` only).
- **Regression scenarios**:
  - Positive: the response exposes `paymentCents` and a clearly named cap.
  - Negative: no field equals the cap under a payment-like name.
- **Enhancement disposition**: Confirmed - `advertisedPaymentCents: Math.round(acres * definition.rateCentsPerAcre)`
  (`programs.ts:683-685`) while `paymentCents` is half of that (source-verified).

## EQ-06 (line range corrected) - `allocateExtendedPrograms` is published but unwired

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/programs.ts#allocateExtendedPrograms` (`:649-696`)
- **Why it matters**: the helper that allocates applications in stable order and exhausts pools has no caller in `src` (grep: only its definition), while the live path re-implements `min(requested, poolRemaining)` inline (`:583-627`). Two allocation authorities can drift.
- **Exact fix**: route the live `apply_grant` cost-share payment through `allocateExtendedPrograms`, or mark the helper advisory and delete the duplicate inline math.
- **Regression scenarios**:
  - Positive: a single application returns the same payment from both paths.
  - Negative: an over-pool application is truncated identically by both.
- **Enhancement disposition**: Corrected line range - the function is
  `engine/programs.ts:649-681` (not `:649-696`) (source-verified). The substance is
  confirmed: no production caller invokes it; it is only re-exported from the public
  barrels (`public/engine.ts:276`, `public/engine-finance.ts:196`, `api-manifest.json:268`).
  The live path re-implements the pool math inline at `programs.ts:583-627`.

## EQ-07 - Conservation gate covers only `crp_planting` violations

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:578-582`
- **Why it matters**: EQIP's conservation eligibility is reduced to one violation kind, so other persisted compliance violations do not block it. This is a partial compliance gate and may understate the program's real eligibility rules.
- **Exact fix**: derive `conservationCompliant` from the same conservation authority the FSA path uses (`engine/programs.ts#fsaEligibility` conservation check) rather than a single kind.
- **Regression scenarios**:
  - Positive: a wetland violation blocks EQIP with `CONSERVATION_NONCOMPLIANCE`.
  - Negative: a clean farm is unaffected.
- **Enhancement disposition**: Confirmed - `conservationCompliant` for EQIP is
  `!(violations.some((v) => v.kind === 'crp_planting'))` (`programs.ts:578-582`), and the
  preapproval path repeats the same single-kind check (`:967-977`) (source-verified).
  Improved fix: the suggested FSA authority is not broader - the FSA election path builds
  `conservationCompliant` with the same `crp_planting`-only predicate (`:788-790`) before
  calling `fsaEligibility`. A real fix needs a shared conservation-violation authority (all
  persisted violation kinds, or a documented list) used by EQIP, preapproval and FSA
  together; otherwise changing EQIP alone would make the programs disagree.

## New findings (enhancement pass)

## NEW-01 - EQIP payment is not bound to a field, a practice or any work evidence

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts#apply_grant` (`:533-537`, `:563-570`, `:632-670`); `src/farmbench/engine/programs.ts#extendedProgramPaymentCents` (`:631-646`); `src/farmbench/tools/registry/programs.ts#apply_eqip_preapproval` (`:953-1006`)
- **Why it matters**: the EQIP branch reads only `acres` from the caller, never `fieldId`,
  and never checks the acres against a field, the farm's acreage, an eligible practice or a
  completed work order. Preapproval deliberately ignores acres (`:955-957`). Payment is
  `acres × 1900` up to the 45,000,000 c pool, so an agent can claim any acreage - far beyond
  the farm - with no practice work at all. This is the "caller-forged values" failure of the
  Reachable gate and it makes the EQ-01/EQ-04 economics moot.
- **Exact fix**: require `fieldId`; reject `acres > field.acres`; require the preapproval to
  be keyed by field and practice; require a completed conservation work order (or filed
  practice evidence) for that field before payment; pass the field-derived cost as
  `stateBoundCostCents`.
- **Regression scenarios**:
  - Positive: a 100-acre field applies for 80 acres of an approved practice -> payment is
    `min(80 × 3800 × 50%, 80 × 3800)`.
  - Negative: a 10,000-acre application on a 100-acre farm returns `VALIDATION_ERROR`
    (acres exceed field), and no receivable is posted.

## NEW-02 - The engine's PREAPPROVAL_REQUIRED gate is unreachable from the registry

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/programs.ts#evaluateExtendedProgram` (`:589-596`); `src/farmbench/tools/registry/programs.ts` (`:585-604`)
- **Why it matters**: the engine gate only runs when `application.preapprovalRecords !== undefined`,
  but the registry never passes `preapprovalRecords` or `preapprovalKey`; the handler
  duplicates the check through `applications.includes('eqip_preapproval:<year>')`
  (`:571-573`). Two authorities for one rule, and direct engine callers get different behavior
  from the public tool.
- **Exact fix**: pass `preapprovalRecords: applications` and
  `preapprovalKey: eqipPreapprovalKey(state.clock.yearIndex)` into `evaluateExtendedProgram`
  and delete the handler-local duplicate.
- **Regression scenarios**:
  - Positive: with the preapproval record, the engine accepts and the payment posts.
  - Negative: without it, the engine returns `PREAPPROVAL_REQUIRED` with `enablingTool`.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| EQ-01 | Confirmed (High) |
| EQ-02 | Confirmed (Medium) |
| EQ-03 | Confirmed (Medium) |
| EQ-04 | Confirmed (Medium; fix sequenced after NEW-01) |
| EQ-05 | Confirmed (Low) |
| EQ-06 | Corrected line range (`:649-681`) |
| EQ-07 | Confirmed (Low; fix needs improvement) |
| NEW-01 | New (High) |
| NEW-02 | New (Low) |

Counts: 6 confirmed, 1 corrected, 0 invalidated, 2 new. Runtime not re-probed: seed 42,
current ruleset, opening scenario "standard diversified farm", horizon 365 days.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-EQIP-BIND` - EQIP requires field/practice/preapproval/evidence; cost basis real or flagged fallback. Source: `tools/registry/programs.ts`. Test: `tests/unit/tools/enh-eqip-binding.test.ts; tests/unit/tools/enh-eqip-cost-basis.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
