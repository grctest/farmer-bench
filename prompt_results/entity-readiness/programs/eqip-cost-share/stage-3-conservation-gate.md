# Stage 3 — Conservation gate

## Claim under audit

`evaluateExtendedProgram` checks eligible practice and field state from stored
evidence.

## End-to-end trace

| Step | Evidence |
|---|---|
| Public tool | `apply_grant` (`programId: 'eqip'`). |
| Handler | `apply_grant` computes `conservationCompliant` from persisted violations: `!(state.extendedSystems?.compliance?.violations ?? []).some(v => v.kind === 'crp_planting')` (`src/farmbench/tools/registry/programs.ts:991`–`1000`). |
| Engine gate | `evaluateExtendedProgram`: `if (definition.conservationRequired && !application.conservationCompliant) return reject('CONSERVATION_NONCOMPLIANCE')` (`src/farmbench/engine/programs.ts:628`–`630`); `definition.conservationRequired === true` for eqip (`programs.ts:155`). Same treatment in `apply_eqip_preapproval` (`:1466`). |
| Practice / field evidence | `practiceWorkOrderIds` = every completed work order on the field (`:830`); `practiceCostCents` = `eqipPracticeCostCents` (`:839`); `resolveEqipCostBasis` chooses a recorded practice cost, then booked work-order expenses, then the calibrated per-acre fallback (flagged). |
| Night caller | None for the gate itself; `compliance-night.ts` records the `PROGRAM_APPLICATION_PENDING` notice and the inspection lottery records violations. |
| Observation | Rejection surfaces `CONSERVATION_NONCOMPLIANCE`; success carries `costBasis`, `costBasisIsFallback`, `costBasisNote`. |
| Ledger effect | None until `OK`; on `OK`, receivable/gov_payments entry. |
| Primary symbols | `evaluateExtendedProgram`, `recordViolation`, `ViolationKind`, `INSPECTION_FINE_CENTS`. |

## What the gate actually checks

- It reads **one** violation kind, `crp_planting` (`src/farmbench/engine/compliance.ts:858`).
  Other conservation-relevant kinds (`manure_runoff`, `manure_window`,
  `manure_frozen`, `irrigation_allocation`, `spray_buffer`, …) do not block
  EQIP (EQ-06).
- The filter is **not year-scoped**: any `crp_planting` violation ever recorded,
  in any earlier crop year, permanently blocks EQIP (EQ-06).
- The gate never verifies the specific `practice` is a real conservation
  practice; the practice string is free text and the only evidence is that
  *some* completed work order or expense exists on the field (EQ-05/EQ-07).
- `fieldInfrastructureServiceFactor` (`src/farmbench/engine/infrastructure-service.ts:230`)
  is exported and used inside `infrastructure-service.ts` (line 268), but no
  EQIP path calls it (EQ-05).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| `evaluateExtendedProgram` returns `CONSERVATION_NONCOMPLIANCE` | yes — branch is live | source-verified |
| Gate reads state, not caller assertion | yes — `conservationCompliant` computed in registry; caller field echoed as ignored | source-verified |
| Gate validates the claimed practice | **no** | source-verified |
| Gate covers multiple conservation violation kinds | **no** — `crp_planting` only | source-verified |
| Gate scoped to the crop year | **no** — lifetime | source-verified |
| Field-state factor (`fieldInfrastructureServiceFactor`) consulted | **no** | source-verified |

## Status

- Evidence class: `source-verified` only. Not re-probed at runtime.
- Outcome: **Partial** — the rejection code is wired and state-derived, but the
  evidence it evaluates is narrow (one violation kind, lifetime, practice-blind).

