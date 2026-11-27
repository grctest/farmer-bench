# Function-size refactor — analysis-only audit

Read-only audit of the repository's 800-line function gate against current source (2026-11-27). No function was extracted; every refactor is a proposal in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer doing a behavior-preserving refactor against `bun run function-size`, extracting only along existing responsibility seams and keeping RNG draw order, canonical serialization order and Night subsystem order byte-for-byte. Grounding docs read first: `lat.md/testing.md`, `lat.md/scripts-and-tooling.md`, `lat.md/design-decisions.md`, `lat.md/simulation.md`, `README.md`, `CONTRIBUTING.md`, plus the rest of the non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md) | Identify oversized functions |
| [step-2-map-responsibilities.md](step-2-map-responsibilities.md) | Map responsibilities / pure vs stateful phases |
| [step-3-extract-helpers.md](step-3-extract-helpers.md) | Proposed helper extractions |
| [step-4-preserve-order-and-draws.md](step-4-preserve-order-and-draws.md) | Preserve RNG draws, hash order, subsystem order |
| [step-5-cover-the-helpers.md](step-5-cover-the-helpers.md) | Test coverage for extracted branches |
| [step-6-validation.md](step-6-validation.md) | `bun run function-size/check`, golden, reference-year evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked refactors |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Fail — the size gate is currently red.** A faithful AST reimplementation of `scripts/check-function-length.ts` over 616 files finds **12 functions over 800 lines** (largest 1,193), with empty exception maps in the gate. The canonical `bun run function-size` could not be executed (`bun` missing), so this is a source-verified static result, not a runtime probe. The prompt's named anchors (`runTick` 27, `endPhase` 57, `scoreFarmRun` 43, `invokeTool` 23) are small and are **not** extraction targets; `invokeToolCore` (663) is the real dispatcher pressure point.
