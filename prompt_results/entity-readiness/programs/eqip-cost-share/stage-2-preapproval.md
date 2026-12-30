# Stage 2 — Preapproval

## Claim under audit

The practice must be approved before work begins; a retroactive application
fails with a specific code.

## End-to-end trace

| Step | Evidence |
|---|---|
| Public tool | `apply_eqip_preapproval` (`src/farmbench/tools/registry/programs.ts:1412`) precedes `apply_grant` (`:505`). |
| Handler | `apply_eqip_preapproval` invoke (`programs.ts:1418`–`1505`): validates known `fieldId` and non-empty `practice`, refuses duplicate with `ALREADY_PREAPPROVED`, refuses `crp_planting` violation with `CONSERVATION_NONCOMPLIANCE`, refuses stacking with `PROGRAM_CONFLICT`, then appends `eqip_preapproval:<year>:<field>:<practice>`. |
| Mutation | `programsState.applications += eqip_preapproval:<yearIndex>:<fieldId>:<practice>` (`programs.ts:1430`–`1435`). Key builder `eqipPreapprovalKey` (`:214`). |
| Claim-side gate | `apply_grant` builds `practiceWorkOrderIds` from **all** `status === 'complete'` work orders on the field (`:830`–`838`), then: (a) if any exist and `${!preapproved}` → `PRACTICE_BEFORE_APPROVAL` (`:907`–`920`); (b) if none, and not preapproved → `VALIDATION_ERROR` with `enablingTool: 'apply_eqip_preapproval'` (`:921`–`935`). |
| Engine gate | `evaluateExtendedProgram` (`src/farmbench/engine/programs.ts:613`–`627`) has a `PREAPPROVAL_REQUIRED` branch keyed on `preapprovalRecords`/`preapprovalKey`, and a `PRACTICE_BEFORE_APPROVAL` branch on `practiceStarted && !approved`. The registry never supplies `preapprovalRecords`, so only the registry branch is ever exercised (EQ-09). |
| Night caller | None (preapproval is a pure state marker; no Night job consumes it). |
| Observation | `apply_grant` rejections disclose `enablingTool: 'apply_eqip_preapproval'` and the reason; success returns `preapproved: true`, `fieldId`, `practice`, `practiceWorkOrderIds` (`:1080`). |
| Ledger effect | None — preapproval posts no ledger entry. |
| Primary symbols | `apply_eqip_preapproval`, `eqipPreapprovalKey`, `eqipPreapproved`, `eqipPreapprovedPractices`, `evaluateExtendedProgram`. |

## The gap (EQ-03, High)

`apply_eqip_preapproval` does **not** inspect `state.workOrders`, field history or
the ledger for already-completed practice work, and the persisted marker
carries no day (`eqip_preapproval:<year>:<field>:<practice>`). A retroactive
sequence therefore succeeds:

1. complete a work order on `F-001`;
2. call `apply_grant` for `eqip` → `PRACTICE_BEFORE_APPROVAL` (correct);
3. call `apply_eqip_preapproval` → `OK` (no check for existing work);
4. call `apply_grant` again → `preapproved === true`, `practiceStarted === true`
   → gate `practiceWorkOrderIds.length > 0 && !preapproved` is false → `OK`.

Committed test evidence makes the loophole explicit:
`tests/unit/engine/wave-i-certifications-programs.test.ts:219`–`250` installs a
completed work order, observes `PRACTICE_BEFORE_APPROVAL`, then calls
`apply_eqip_preapproval` **after** the work, and asserts the follow-up
`apply_grant` returns `OK` (evidence class: `committed-artifact`).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Preapproval keyed to field, practice and year | yes | source-verified |
| Duplicate preapproval rejected (`ALREADY_PREAPPROVED`) | yes | source-verified |
| Claim with no preapproval and completed work rejected with `PRACTICE_BEFORE_APPROVAL` | yes, at claim time | source-verified |
| Claim refused while work exists without preapproval | yes | source-verified |
| Preapproval refused once practice work exists | **no** — EQ-03 | source-verified + committed-artifact |
| Preapproval precedes work enforced in ordering | **no** — marker has no day | source-verified |
| `PREAPPROVAL_REQUIRED` reachable from public tool | no (EQ-09) | source-verified |

## Status

- Evidence class: `source-verified` only; committed test evidence cited as
  `committed-artifact`. Not re-probed at runtime.
- Outcome: **Partially enforced — gate is evadable.** The `PRACTICE_BEFORE_APPROVAL`
  code exists and fires when state has work and no preapproval, but preapproval
  can be obtained after the work, so ordering is not enforced.

