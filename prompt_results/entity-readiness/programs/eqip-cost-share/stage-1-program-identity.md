# Stage 1 — Program identity

## Claim under audit

The `eqip` definition loads with its share, lag and practice scope; a
caller-supplied rate is rejected.

## End-to-end trace

| Step | Evidence |
|---|---|
| Public tool | `apply_grant` (`assignments` to `programId: 'eqip'`) and `apply_eqip_preapproval`; both registered in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:94`, `:176`). |
| Handler | `programsToolEntries` → `apply_grant` invoke (`src/farmbench/tools/registry/programs.ts:505`) and `apply_eqip_preapproval` invoke (`:1412`). |
| Definition | `COST_SHARE_DEFINITIONS.eqip` (`src/farmbench/tools/registry/programs.ts:141`): `kind: 'cost_share'`, `deadlineDay: 336`, `paymentLagDays: CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays` (=60), `requiredDocuments: []`, `conflictsWith: ['crp']`, `poolCents: 45_000_000`, `rateCentsPerAcre: eqipCoverCropRateCentsPerAcre()` (=3,800), `costSharePct: 50`, `requiresApprovalBeforePractice: true`, `conservationRequired: true`. |
| Published band | `CALIBRATED_PROGRAMS.eqip` (`src/farmbench/engine/calibrated-finance.ts:359`): rate band 3,400–4,200 c/ac (midpoint `eqipCoverCropRateCentsPerAcre()` = 3,800, `:381`), lag band 60–120 days (midpoint `eqipReimbursementLagDays()` = 90, `:349`), `contractYears: 3`, `aggregateCapCents: 45_000_000`. |
| Caller rate rejected | `apply_grant` never reads a caller `rateCentsPerAcre`; `eligibleCostCents` is overwritten by `resolveEqipCostBasis` for EQIP (`programs.ts:974`), and `eligibleCostCents`/`approved`/`practiceStarted`/`conservationCompliant` are echoed in `ignoredArgs` (`:808`, `:1050`). `evaluateExtendedProgram` rejects `declaredCostCents` with `CALLER_COST_REJECTED` (`src/farmbench/engine/programs.ts:594`) but the registry never passes that field (see EQ-09). |
| Practice scope | **Absent.** `ExtendedProgramDefinition` (`src/farmbench/engine/programs.ts:511`) has no `practices` field, and `apply_eqip_preapproval` accepts any non-empty `practice` string (`:1447`). Confirmed EQ-07. |
| Night caller | None at definition load; definition is used synchronously by `apply_grant`. |
| Observation | `apply_grant` data returns `costSharePct`, `rateCentsPerAcre`, `eligibleCostCents`, `advertisedPaymentCents`, `paymentBasis`, `reimbursementLagDays` (`programs.ts:1072`–`1100`). |
| Ledger effect | A successful application posts a `receivables`/`gov_payments` approval entry (`programs.ts:1060`), never cash. |
| Primary symbols | `COST_SHARE_DEFINITIONS`, `CALIBRATED_PROGRAMS`, `eqipCoverCropRateCentsPerAcre`, `eqipReimbursementLagDays`, `evaluateExtendedProgram`. |

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| One definition (`eqip`) | yes | source-verified |
| Share 50% | yes — `costSharePct: 50` (`programs.ts:154`) | source-verified |
| Lag published and live | **partial** — live lag is band min 60, not the band midpoint 90; `eqipReimbursementLagDays()` has no live caller (EQ-01) | source-verified |
| Rate in published band | yes — 3,800 is the 3,400–4,200 midpoint | source-verified |
| Practice scope on the definition | **no** — unbounded free-text practice (EQ-07) | source-verified |
| Caller-supplied rate rejected | yes — overwritten/`ignoredArgs` echoed | source-verified |
| Caller-declared cost rejected with `CALLER_COST_REJECTED` | **no** on the public path — only reachable from direct engine callers (EQ-09) | source-verified |

## Status

- Evidence class: `source-verified` only. Not re-probed at runtime.
- Outcome: **Partial** — definition is exposed with share and calibrated rate,
  but has no practice scope and its live lag is the band minimum, not the
  calibrated band value.

