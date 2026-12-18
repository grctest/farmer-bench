# Stage 3: Conservation gate

Verdict: **Partial** · Evidence class: **source-verified**.

Frame: seed 7, `standard`, default opening, 365-day horizon (recorded only; no dispatcher probe). The gate's narrowness is established statically; no seeded violation was triggered at runtime.

## Evidence matrix

| Gate | Status | Evidence | Exact source symbol |
|---|---|---|---|
| Exposed | Pass | The boolean is computed in both public handlers and consumed by the shared engine evaluator. | `registry/programs.ts:994-998`, `:1472-1482`; `src/farmbench/engine/programs.ts:628-630` |
| Reachable | Pass | Reads `state.extendedSystems.compliance.violations` from persisted state. | `registry/programs.ts:1472`, `:994-996` |
| Executed | Pass (shape) | `CONSERVATION_NONCOMPLIANCE` is returned by `evaluateExtendedProgram` when `conservationRequired && !conservationCompliant`. | `src/farmbench/engine/programs.ts#evaluateExtendedProgram:628-630`; code declared at `:496-508` |
| Effective | **Fail** | The caller derives `conservationCompliant` solely from `violations.some(v => v.kind === 'crp_planting')`. Other persisted conservation-relevant kinds (spray drift/buffer/label/annual-rate, manure window/frozen/runoff, irrigation allocation, certification fraud, etc.) do not block EQIP. | `registry/programs.ts:994-998`, `:1472-1482`; `src/farmbench/engine/compliance.ts#ViolationKind` (`:780-809`), `#INSPECTION_FINE_CENTS` (`:812-838`) |
| Observable | Pass | Rejection carries `CONSERVATION_NONCOMPLIANCE` with `enablingTool: 'file_report'` on preapproval. | `registry/programs.ts:1473-1481` |
| Settled | Pass | Refusal returns unchanged state; nothing posts. | `registry/programs.ts:1474-1481`, `:1024-1038` |
| Repeatable | Pass | Violations persist on the compliance seam and are re-read on each call. | `src/farmbench/engine/compliance.ts#recordViolation:1064` |

## Complete trace

| Element | Value | Symbol |
|---|---|---|
| Public tool | `apply_eqip_preapproval`, `apply_grant` | `registry/programs.ts:1406`, `:502` |
| Handler | Derives `conservationCompliant` from `crp_planting` only; passes boolean to evaluator | `registry/programs.ts:994-998`, `:1472-1482` |
| Mutation | None on refusal; preapproval/claim markers only on success | `registry/programs.ts:1490-1508`, `:1078-1108` |
| Night caller | Compliance Night sweeps write violations; no EQIP-specific Night gate | `engine/compliance.ts#sweepComplianceFilings`; `engine/finance/compliance-night.ts:142` |
| Observation | Rejection code + enabling tool; no dedicated conservation-evidence readout for EQIP | `registry/programs.ts:1473-1481` |
| Ledger effect | None | `registry/programs.ts:1474-1481` |
| Evidence class | source-verified | all of the above |

## Notes

- `evaluateExtendedProgram` itself consumes only a boolean (`:628-630`); it cannot distinguish a clean farm from one carrying a spray or manure violation. The narrowness lives in the two callers, not in the allocator.
- **EQ-06 (Medium):** derive the gate from a typed conservation predicate shared with certifications (e.g. all conservation-relevant `ViolationKind`s, or `certificationHabitatWorkRecorded`-style evidence), rather than the single `crp_planting` kind. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).
- **Historical:** prior F-03 is re-confirmed as EQ-06 and remains open.
