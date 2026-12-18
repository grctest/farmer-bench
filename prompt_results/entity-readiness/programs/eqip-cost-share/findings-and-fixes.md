# Findings and fixes: EQIP cost-share (current-source re-verification)

Evidence: every statement below is **source-verified** from current files. No runtime probe was run; "runtime-probed" and "committed-artifact" are not claimed. Prior-report content is **historical**.

Severity counts: **Critical 0 · High 2 · Medium 4 · Low 3** (9 open items).

---

## EQ-03 (High) — Preapproval can be obtained after the practice work

- **Where:** `src/farmbench/tools/registry/programs.ts#eqipPreapprovalKey` (`:215-221`) and `#apply_eqip_preapproval` (`:1406-1511`); claim checks `src/farmbench/tools/registry/programs.ts:901-926`; engine gate `src/farmbench/engine/programs.ts#evaluateExtendedProgram` (`:621-627`).
- **Current behavior:** the preapproval marker carries only year/field/practice, no issue day. The claim tests only whether that marker exists. A completed work order plus a later preapproval makes both `practiceWorkOrderIds.length > 0` and `preapproved === true`, so `PRACTICE_BEFORE_APPROVAL` is skipped and `practiceStarted && !approved` is false in the engine. Payment posts.
- **Why it matters:** `requiresApprovalBeforePractice: true` (`registry/programs.ts:155`) is the central eligibility promise; an agent can complete the practice and then self-approve, turning a gated program into an on-demand grant.
- **Exact fix:** extend the key to `eqip_preapproval:<year>:<field>:<practice>:<day>` (or store an issue tick in a parallel funds key), parse the day in `#eqipPreapproved`/`#eqipPreapprovedPractices` (`:258-291`), and at claim time compare it to each practice work order's completion tick (converted with `clockAtTick`). If any completed order's completion day precedes the preapproval day, return `PRACTICE_BEFORE_APPROVAL` with `enablingTool: 'apply_eqip_preapproval'`. Keep `NON_PROGRAM_PREFIXES` entry `eqip_preapproval:` (`:207`) unchanged.
- **Positive regression:** preapprove on day 40, complete the practice work order on day 60, claim on day 70 → `OK`, one state-bound record, one scheduled payment.
- **Negative regression:** complete the work order on day 40, preapprove on day 60, claim on day 70 → `PRACTICE_BEFORE_APPROVAL`, no `scheduled` item, no ledger posting, no `eqip_paid:` marker.

## EQ-02 (High) — Eligible-cost basis counts unrelated completed work orders

- **Where:** `src/farmbench/tools/registry/programs.ts:826-834` (`practiceWorkOrderIds`), `#eqipWorkOrderCostCents` (`:359-384`), `#resolveEqipCostBasis` (`:398-439`), cost gate `:927-943`.
- **Current behavior:** every `status === 'complete'` work order on the field is treated as practice work; every expense-account debit whose memo mentions any of those ids is summed as eligible cost. A harvest or spray order on the same field both satisfies the work gate and inflates the 50% share (bounded by `acres × 3800c`).
- **Why it matters:** the 50% share must be derived from the actual practice cost, not from unrelated field expenses; provenance is wrong even when the per-acre cap limits the amount.
- **Exact fix:** filter `practiceWorkOrderIds` to orders whose `operation`/`effectData` matches the preapproved practice (e.g. cover-crop planting), restrict `eqipWorkOrderCostCents` to those ids and to expense postings bound to the same order id/field, and keep `calibrated_per_acre_fallback` explicitly flagged as today. Do not credit an order completed before preapproval (see EQ-03).
- **Positive regression:** a preapproved cover-crop work order with a 400,000c expense posting on a 100-acre field yields `costBasis: 'work_order_cost'`, `paymentCents: 190,000` (min(400,000×50%, 100×3,800)).
- **Negative regression:** a completed harvest order on the same field, with no cover-crop order and no recorded practice cost, yields `VALIDATION_ERROR` "no completed practice work or recorded practice cost on field"; its expense debits never enter `eligibleCostCents`.

## EQ-01 (Medium) — Two lag authorities: paid lag is band minimum, midpoint helper is dead

- **Where:** `src/farmbench/tools/registry/programs.ts:149` (`paymentLagDays: CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays`), response `reimbursementLagDays` at `:1142`; `src/farmbench/engine/calibrated-finance.ts#eqipReimbursementLagDays` (`:336-341`).
- **Current behavior:** the live definition pays on day `applicationDay + 60`; `eqipReimbursementLagDays()` returns the band midpoint (90) but has **no caller in `src/`** (source-verified repository-wide symbol search). Prior audit claimed the midpoint was published in a readout; current source shows it is not.
- **Why it matters:** two engine authorities describe "the" EQIP reimbursement lag; the choice of 60 vs 90 changes the cash date and the scheduled deadline, so the band midpoint cannot silently be assumed.
- **Exact fix:** make one authority live — set `paymentLagDays: eqipReimbursementLagDays()` in `COST_SHARE_DEFINITIONS.eqip` and derive the tool's `reimbursementLagDays` field from `definition.paymentLagDays` (already done at `:1142`); alternatively delete the dead helper and document that the published paid lag is the band minimum. Assert `dueDay - applicationDay === definition.paymentLagDays` in a regression test.
- **Positive regression:** definition lag equals `eqipReimbursementLagDays()`; an application on day 100 schedules `dueDay 190` (midpoint 90) and `reimbursementLagDays: 90` in the response.
- **Negative regression:** the band-minimum constant can no longer be substituted for the published lag without changing the single authority; a test pins `dueDay - applicationDay` to the published value.

## EQ-04 (Medium) — `allocateExtendedPrograms` is not live

- **Where:** `src/farmbench/engine/programs.ts#allocateExtendedPrograms` (`:673-705`); live pool handling at `src/farmbench/tools/registry/programs.ts:999-1000`, `:1093-1095`.
- **Current behavior:** the allocator evaluates applications in stable order and exhausts each pool, but no production path calls it. `apply_grant` reads `programsState.funds[baseProgram]` and writes `poolRemainingAfterCents` directly.
- **Why it matters:** the documented pool-exhaustion semantics are advisory; concurrent applications in one batch each read the same pre-call state and are serialized only by dispatcher commit order, not by the allocator's declared ordering.
- **Exact fix:** in the EQIP/cost-share branch, build one `ExtendedProgramApplication`, call `allocateExtendedPrograms([definition], [application])`, and persist the returned `poolRemainingAfterCents`, `poolTruncated` and `code`; reject `FUNDS_EXHAUSTED` from that decision. Keep `programsState.funds.eqip` as the persisted pool.
- **Positive regression:** two sequential claims each read the updated pool, and the second is truncated or refused when the first exhausts it, matching allocator order.
- **Negative regression:** no payment exceeds `CALIBRATED_PROGRAMS.eqip.aggregateCapCents` (45,000,000c) even across repeated claims.

## EQ-06 (Medium) — Conservation gate checks only `crp_planting`

- **Where:** `src/farmbench/tools/registry/programs.ts:994-998` and `:1472-1482`; `src/farmbench/engine/programs.ts:628-630`; `src/farmbench/engine/compliance.ts#ViolationKind` (`:780-809`).
- **Current behavior:** `conservationCompliant` is `!violations.some(v => v.kind === 'crp_planting')`. Spray, manure, irrigation-allocation and certification-fraud violations are persisted but do not block EQIP.
- **Why it matters:** a farm with an open conservation-relevant breach can still preapprove and claim a conservation practice.
- **Exact fix:** add `conservationCompliantForEqip(state)` in `src/farmbench/engine/programs.ts` that fails on a typed set of conservation-relevant `ViolationKind`s (at minimum spray_label/drift/pollinator/annual_rate, manure_window/frozen/runoff, irrigation_allocation, crp_planting, certification_fraud), and call it from both `apply_eqip_preapproval` and `apply_grant`. Share the predicate with the certification evidence path instead of duplicating the list.
- **Positive regression:** a farm with no active conservation violations preapproves and claims normally.
- **Negative regression:** an open `manure_runoff` or `spray_drift` violation returns `CONSERVATION_NONCOMPLIANCE` from both tools with no state change.

## EQ-07 (Medium) — Preapproval practice is an unbounded caller label

- **Where:** `src/farmbench/tools/registry/programs.ts:1436-1445` (practice check), `:1447-1451` (key), `:812-822` (practice inferred from the single preapproved practice).
- **Current behavior:** any non-empty string is accepted as a practice and becomes part of the preapproval and claim keys; no catalog, acreage or cost expectation is bound. A colon-containing label also breaks the `entryBinds`/`eqipPreapprovedPractices` parsing (`:241-291`).
- **Why it matters:** an arbitrary label can be preapproved and then used to claim a 50% share on field work that was never a conservation practice.
- **Exact fix:** introduce a closed `EQIP_PRACTICES` constant (e.g. `cover_crop`, `buffer_strip`, `habitat`) in `src/farmbench/engine/programs.ts`, validate `practice` against it in `apply_eqip_preapproval`, persist field acres with the marker, and reject unknown or colon-containing labels with `VALIDATION_ERROR` naming the catalog as enabling tool. Mirror the check in the claim branch.
- **Positive regression:** `practice: 'cover_crop'` on a known field preapproves and later claims successfully.
- **Negative regression:** `practice: 'anything'` returns `VALIDATION_ERROR` and writes no `eqip_preapproval:` marker.

## EQ-05 (Low) — `fieldInfrastructureServiceFactor` has no EQIP caller

- **Where:** `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` (`:210-233`); its only caller is `#applyInfrastructureServiceDerates` (`:242-248`). No reference in `registry/programs.ts` or `engine/programs.ts`.
- **Current behavior:** the factor is computed and persisted to `field.infrastructureServiceFactor`, but the EQIP practice-condition/cost path never reads it; condition is judged only from completed work orders and booked expenses.
- **Why it matters:** a failed access/drainage asset cannot degrade an EQIP practice's eligible cost, so two fields with identical work orders but different service condition pay the same share.
- **Exact fix:** read `state.fields.find(f => f.id === eqipFieldId)?.infrastructureServiceFactor ?? fieldInfrastructureServiceFactor(state, eqipFieldId)` in `#resolveEqipCostBasis` and apply it as a documented multiplier on the non-fallback cost, surfacing the factor in the response; or remove the stale EQIP association if the product decision is to keep condition out of cost-share.
- **Positive regression:** a field with a healthy asset (factor 1) keeps the full work-order cost basis.
- **Negative regression:** a failed access asset (factor < 1) lowers `eligibleCostCents` and the payment by the published factor, with the factor disclosed.

## EQ-08 (Low) — Advertised "recorded practice cost" basis has no writer

- **Where:** `src/farmbench/engine/programs.ts#programPracticeCostKey` (`:212-226`) and `#filedProgramPracticeCostCents` (`:228-244`); `src/farmbench/tools/registry/programs.ts#eqipPracticeCostCents` (`:311-332`) and tool description at `:511`.
- **Current behavior:** no tool or Night path calls `programPracticeCostKey`, so `eqipPracticeCostCents` always returns null and the `state_bound_practice_cost` branch of `resolveEqipCostBasis` is unreachable, despite the description offering "a recorded practice cost on the field" as a valid path.
- **Why it matters:** the public description advertises an acceptance route the agent cannot execute; agents may spend rounds trying to record a cost.
- **Exact fix:** add a `record_eqip_practice_cost` tool (or extend `apply_eqip_preapproval`) that calls `programPracticeCostKey('eqip', yearIndex, '<field>:<practice>', costCents)` only when a matching completed work order/expense exists, or delete the reader and remove the advertised path from the description.
- **Positive regression:** a recorded practice cost for a preapproved field/practice is used as `costBasis: 'state_bound_practice_cost'`.
- **Negative regression:** absent the marker, the resolver falls back to filtered work-order cost (EQ-02 fix) and never invents a state-bound cost.

## EQ-09 (Low) — Stacking conflict is farm-wide, not acreage/practice-year bound

- **Where:** `src/farmbench/engine/programs.ts#programStackingConflict` (`:78-105`), `#crpConservationConflict` (`:265-284`); `src/farmbench/tools/registry/programs.ts:793-802`, `:1017` and `:1483-1489`.
- **Current behavior:** `normalizeProgramId` reduces every `crp:<parcel>` to `crp`, so any CRP enrollment on the farm blocks EQIP on any field. The parcel- and year-aware `crpConservationConflict` is used by `enroll_ecosystem_market_season` (`registry/programs.ts:1544-1560`) but not by EQIP. No practice-year binding exists.
- **Why it matters:** over-broad false positives block a legitimate EQIP claim on acreage with no CRP, and the documented "same practice year" scope is not represented.
- **Exact fix:** in the EQIP branch, resolve `crpConservationConflict(state, eqipFieldId, state.clock.yearIndex)` and reject with `PROGRAM_CONFLICT` naming that application; pass to `evaluateExtendedProgram` an `activeProgramIds` list with CRP entries for other parcels removed, while keeping the generic pair table for non-EQIP callers.
- **Positive regression:** CRP on parcel A, EQIP claim on a field in parcel B with same practice year → `OK`, no conflict.
- **Negative regression:** CRP on the claim field's own parcel (or a paid CRP year marker) → `PROGRAM_CONFLICT`, no state change.

---

## Resolved since prior audit

These were checked against current source and are **not** re-reported as open:

- **State-bound claim + once settlement** (operator post-remediation note): `apply_grant` writes `eqip:<field>:<practice>:<year>` (`registry/programs.ts:1083-1092`) and `funds.eqip_paid:<year>:<field>:<practice> = 1` (`:1096-1104`); `grantReceiptsNight` settles the `grant_payment` with once key `settlement:grant:<item.id>:<yearIndex>` and removes it from `scheduled` (`transfers-night.ts:268-324`), called from `finance-system.ts:174`. Source-verified.
- **CRP conflict in both gates** (operator post-remediation note): `programStackingConflict` contains `eqip:crp`/`crp:eqip` (`engine/programs.ts:94-103`); `apply_grant` checks it at `:796` and passes `conflictApplications` to `evaluateExtendedProgram` at `:1017`, which re-checks at `:603-612`; preapproval checks at `:1483`. Source-verified. (The acreage-scope refinement is separately filed as EQ-09.)
- **Documented rejection codes** (operator post-remediation note): `evaluateExtendedProgram` declares and returns `INVALID_APPLICATION`, `DEADLINE_PASSED`, `MISSING_DOCUMENT`, `PROGRAM_CONFLICT`, `PRACTICE_BEFORE_APPROVAL`, `CONSERVATION_NONCOMPLIANCE`, `PREAPPROVAL_REQUIRED`, `FUNDS_EXHAUSTED`, `CALLER_COST_REJECTED` (`engine/programs.ts:496-508`, `:583-644`). Source-verified.
- **Field-infrastructure service factor status**: still exported with a live non-EQIP caller (`infrastructure-service.ts:210-233`, `:248`), confirming the operator's note that it has no EQIP caller; tracked as EQ-05 rather than as a new regression.
- **EQ-01 re-scoping**: the prior audit's claim that the midpoint helper is used by a live readout is **not** supported by current source — `eqipReimbursementLagDays` is dead. The finding is retained only as a dual-authority issue.
- No actual code remediation of EQ-01/02/03/04/05/06/07/08 was found between the prior report and this re-run; all are re-derived from current source, not carried over unverified.
