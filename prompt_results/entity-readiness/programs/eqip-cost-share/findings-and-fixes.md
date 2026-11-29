# Findings and fixes — `eqip` (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## EQ-01 — Published rate and lag diverge from the calibrated band [High]

- **Evidence**: `COST_SHARE_DEFINITIONS.eqip` (`tools/registry/programs.ts:117-129`) sets `rateCentsPerAcre: 4,500` and `paymentLagDays: 45`. `CALIBRATED_PROGRAMS.eqip` (`engine/calibrated-finance.ts:325-333`) publishes `minRateCentsPerAcre: 3,400`, `maxRateCentsPerAcre: 4,200`, `reimbursementLagMinDays: 60`, `reimbursementLagMaxDays: 120`, `contractYears: 3`, `aggregateCapCents: 45,000,000`. `eqipCoverCropRateCentsPerAcre()` (`:346-352`) uses the midpoint 3,800¢/acre, which the tool never calls. The tool's 4,500 exceeds the band max and its 45-day lag is below the published minimum.
- **Impact**: the advertised 50% cost-share prices from a rate outside the calibrated band and pays earlier than the published reimbursement window — materially misleading economics and a valuation inconsistency with quotes/read-outs.
- **Exact fix**: derive the tool definition from `CALIBRATED_PROGRAMS.eqip` (use `eqipCoverCropRateCentsPerAcre()` and a lag inside 60–120), or raise a documented, deliberate divergence with its own provenance rather than silently reconciling.
- **Positive regression**: an approved application's `paymentCents`, `rateCentsPerAcre` and `reimbursementLagDays` all fall inside the published calibrated band/window.
- **Negative regression**: a caller passing a higher `eligibleCostCents` cannot exceed `acres × bandMax`, and a CRP-conflicted field still returns `PROGRAM_CONFLICT`.

## EQ-02 — Practice cost is caller-declared [High]

- **Evidence**: `apply_grant` (`tools/registry/programs.ts:480-484`) sets `eligibleCostCents = numberArg(input, 'eligibleCostCents', Math.round(acres * definition.rateCentsPerAcre))`. `extendedProgramPaymentCents` (`engine/programs.ts:447-460`) then pays `min(eligibleCostCents × 50%, acres × 4,500)`. No tool reads a persisted practice-cost record or a completed-work cost stamp; `eligibleCostCents` is echoed in the response (`:575`) but not cross-checked against state.
- **Impact**: the "share derived from actual practice cost" gate is not simulated — an agent can declare an arbitrarily high cost and reach the per-acre cap without doing a priced practice.
- **Exact fix**: derive `eligibleCostCents` from a state-backedpractice record (e.g. completed conservation work order or input purchases for the field), pass that value into `evaluateExtendedProgram`, and echo any caller value in `ignoredArgs`.
- **Positive regression**: a field with recorded practice cost of 3,800¢/acre pays 50% (1,900¢/acre); a field with no record returns a specific missing-cost code.
- **Negative regression**: a caller-supplied `eligibleCostCents` of 99,999,999 does not change `paymentCents`.

## EQ-03 — Preapproval/conservation are caller booleans, conservation defaults true [Medium]

- **Evidence**: `apply_grant` passes `practiceStarted: input['practiceStarted'] === true`, `approved: input['approved'] === true`, and `conservationCompliant: input['conservationCompliant'] !== false` (`programs.ts:501-503`). The `!== false` default means an omitted conservation flag is treated as compliant. `evaluateExtendedProgram` checks these flags (`engine/programs.ts:413-422`) but has no state authority behind them.
- **Impact**: an agent can declare `approved: true` after starting the practice and avoid `PRACTICE_BEFORE_APPROVAL`; an agent that omits `conservationCompliant` is assumed compliant.
- **Exact fix**: derive `approved`/`practiceStarted` from a persisted preapproval record and work-order state; require an explicit `conservationCompliant` true derived from `state.extendedSystems?.compliance` rather than defaulting on omission.
- **Positive regression**: a practice started with no prior preapproval record returns `PRACTICE_BEFORE_APPROVAL` regardless of caller flags.
- **Negative regression**: an application that omits `conservationCompliant` is refused with `CONSERVATION_NONCOMPLIANCE` or a validation code, not silently accepted.

## EQ-04 — No persisted preapproval record or tool [Medium]

- **Evidence**: no tool in `tools/registry/programs.ts`, `advanced-systems.ts` or `certification.ts` writes a preapproval marker that `apply_grant` reads; `programsState.applications` keys created by the tool are the program id itself (`programs.ts:557`), which is written **after** the gate (`:487-506`). A search for `eqip` outside the definition/handler finds only the calibrated band and stacking tables.
- **Impact**: the documented "practice must be approved before work begins" lifecycle has no state seam; preapproval is purely an argument to the claiming call.
- **Exact fix**: add an `apply_eqip_preapproval` tool that writes `eqip_preapproved:<year>:<field>` after conservation/document checks, and make `apply_grant` require that marker before accepting `approved`.
- **Positive regression**: a preapproved field pays once; a retroactive application without the marker returns `PRACTICE_BEFORE_APPROVAL` with `enablingTool: 'apply_eqip_preapproval'`.
- **Negative regression**: a second application for the same field/practice returns a specific duplicate code with no second receivable.

## Now-fixed / resolved

- `evaluateExtendedProgram` is live and returns all documented rejection codes (`engine/programs.ts:389-443`); `apply_grant` writes a state-bound record and scheduled payment (`programs.ts:525-564`), settled once by `grantReceiptsNight`.
- `programStackingConflict` includes `eqip:crp`/`crp:eqip` (`:91-92`) and is checked in both `apply_grant` (`:468-472`) and `evaluateExtendedProgram` (`:403-412`).
- No caller-supplied rate key exists; the only price inputs are definition constants (EQ-01) and the caller cost (EQ-02).

## Non-findings / verified-correct boundaries

`grantReceiptsNight` settles the due receivable and removes the scheduled item (`finance/transfers-night.ts:212-264`), so the payment posts once. `RATES_PENDING`/`FUNDS_EXHAUSTED` branches return non-destructive codes (`programs.ts:514-519`) and the handler never posts cash synchronously.
