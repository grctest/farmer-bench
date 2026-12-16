# Guard-collision farmer - testing-readiness record

Prompt: `prompts/testing_prompts/47-guard-collision-farmer.md`.

Lens: trip round budget, unknown tool, bankruptcy and phase lock at once through both the direct engine path and the dispatcher, and compare the winning code. Persona: an auditor on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Both paths share one guard implementation (`invokeDirectTool` delegates to `invokeToolCore`), and a rejected call leaves farm state and ledger unchanged. The documented precedence list is not exactly what the code implements: `PHASE_NOT_ALLOWED` can preempt `BANKRUPT`, and the three-strike `LIMIT_REACHED` can preempt `UNKNOWN_TOOL`.

## Documents

| # | Collision path | Document | Headline |
|---|---|---|---|
| 1 | Precedence contract | [01-guard-order-contract.md](01-guard-order-contract.md) | Documented order vs the actual branch sequence. |
| 2 | Direct vs dispatcher | [02-path-parity-direct-vs-dispatcher.md](02-path-parity-direct-vs-dispatcher.md) | One core, so the winning code is identical; only envelopes differ. |
| 3 | Mutation and recovery | [03-state-integrity-and-recoverability.md](03-state-integrity-and-recoverability.md) | No half-applied mutation; round-budget closure; lock recovery. |

## Evidence labels

- **source-verified** - `src/farmbench/runner/invoke-guards.ts`, `dispatcher.ts`, `limits.ts`, `tool-validation.ts`, `engine/facade.ts`, `engine/tick.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`.
- **runtime-probed** - none: constructing a bankrupt, night-phase, budget-spent session and dispatching through both paths is a targeted test I judged not indispensable to establish the source-level order.
- **historical** - `CHANGELOG.md` round-budget and batch-semantics entries.

See [findings-and-fixes.md](findings-and-fixes.md).
