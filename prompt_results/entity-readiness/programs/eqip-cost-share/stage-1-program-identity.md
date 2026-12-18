# Stage 1: Program identity

Verdict: **Pass** (with a lag-authority caveat, EQ-01) · Evidence class: **source-verified**.

Frame: seed 7, `standard`, default opening, 365-day horizon (recorded only; no dispatcher probe). Prior text in this folder is treated as **historical**.

## Evidence matrix

| Gate | Status | Evidence | Exact source symbol |
|---|---|---|---|
| Exposed | Pass | One `eqip` definition in `COST_SHARE_DEFINITIONS`; one application tool `apply_grant` (order 24) and its preapproval companion `apply_eqip_preapproval` (order 24.2). Closed provider schemas: `apply_grant` via `schemaWithExtraArgs`, `apply_eqip_preapproval` via generated fallback; `fieldId`/`practice` are in the shared key set. | `src/farmbench/tools/registry/programs.ts#COST_SHARE_DEFINITIONS` (`:142-157`), `programsToolEntries` (`:502`, `:1406`); `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (`:1206`, `:1343`); `#schemaWithExtraArgs` (`registry/schema-extras.ts:17-43`) |
| Reachable | Pass | Program id `eqip` resolves in the tool branch; phase `M/A/E`. | `src/farmbench/tools/registry/programs.ts:545`, `:753`, `:792` |
| Executed | Pass | Definition loads share 50, lag `reimbursementLagMinDays` (60), cap `eqipCoverCropRateCentsPerAcre()` = midpoint(3400,4200) = 3800c/ac, pool `aggregateCapCents` = 45,000,000c, `conflictsWith: ['crp']`, `requiresApprovalBeforePractice: true`, `conservationRequired: true`. | `.../registry/programs.ts:145-157`; `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS` (`:346-365`), `#eqipCoverCropRateCentsPerAcre` (`:368-373`) |
| Effective | Pass | Caller rate keys are outside the closed schema; `eligibleCostCents`, `approved`, `practiceStarted`, `conservationCompliant` are echoed in `ignoredArgs` for EQIP. Only the definition's `costSharePct` and `rateCentsPerAcre` reach `evaluateExtendedProgram`. | `.../registry/programs.ts:803-808`, `:1001-1023`, `:1117-1142`; `src/farmbench/engine/programs.ts#evaluateExtendedProgram` (`:557-652`) |
| Observable | Pass | Tool response publishes `costSharePct`, `rateCentsPerAcre`, `paymentBasis`, `reimbursementLagDays`. | `.../registry/programs.ts:1117-1142` |
| Settled | Pass | A `grant_payment` scheduled item is created at application and settled once by Night (stage 5). | `.../registry/programs.ts:1047-1060`; `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (`:260-326`) |
| Repeatable | Pass | Definition is a module constant; no per-run mutation. | `.../registry/programs.ts:142-171` |

## Complete trace

| Element | Value | Symbol |
|---|---|---|
| Public tool | `apply_grant` (programs, `M/A/E`), `apply_eqip_preapproval` (programs, `M/A/E`), `get_programs` (observe, `*`) | `registry/programs.ts:502`, `:1406`; `registry/observe.ts:1301` |
| Handler | `programsToolEntries` invoke branches for `baseProgram === 'eqip'` | `registry/programs.ts:792-1155` |
| Mutation | None at identity stage; the definition is read-only | `registry/programs.ts:142-157` |
| Night caller | `grantReceiptsNight` invoked from the finance Night chain | `engine/finance-system.ts:174`; `engine/finance/transfers-night.ts:260` |
| Observation | `costSharePct`, `rateCentsPerAcre`, `reimbursementLagDays`, `paymentBasis`; `get_programs` returns raw applications/funds | `registry/programs.ts:1117-1142`; `registry/observe.ts:1378-1409` |
| Ledger effect | None at identity stage (receivable is posted at claim, stage 5) | `registry/programs.ts:1061-1077` |
| Evidence class | source-verified | all of the above |

## Notes

- The 50% share is a literal in the live definition, not a calibrated field of `CALIBRATED_PROGRAMS.eqip`; it matches the published tool description and the `lat.md/information-programs.md` requirement that a caller assertion cannot set a program payment. This is consistent, not a divergence.
- **EQ-01 caveat:** the lag stored on the definition is `reimbursementLagMinDays` (60). `src/farmbench/engine/calibrated-finance.ts#eqipReimbursementLagDays` (`:336-341`) returns the band midpoint (90) but has **no caller anywhere in `src/`** (source-verified by repository-wide symbol search). The live path therefore uses the band minimum while a second, dead engine helper represents "the" lag. This is tracked as Medium in [findings-and-fixes.md](findings-and-fixes.md); it does not fail identity, which loads a lag inside the published 60-120 band.
- **Historical (prior audit):** the earlier report claimed the midpoint helper was live in a readout. Current source shows it is not; the finding is re-scoped as a dual-authority/dead-helper issue, not as a live readout divergence.
