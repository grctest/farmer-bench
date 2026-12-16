# Perturbation-roundtrip farmer — agent-readiness audit

Lens: under renamed-tool/label perturbation, translated calls still mutate the same canonical state. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Translation restores the canonical tool name before dispatch, argument names are never renamed (only reordered), and the prompt rewrite is pure. Gaps: the independent profile-parity verifier named by the docs has no production implementation, the `renamed` profile renames only one prompt line, and the units translation path is never enabled in production.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Perturbation contract | [01-perturbation-contract.md](01-perturbation-contract.md) | `applyPromptPerturbation` rewrites a string only. |
| 2 | Renamed tool list | [02-renamed-tool-list.md](02-renamed-tool-list.md) | `_v2` suffix on the `Available tools:` line, reversible. |
| 3 | Call translation | [03-call-translation.md](03-call-translation.md) | Name suffix stripped; args are copied, reordered or hectare-converted. |
| 4 | Dispatcher execution | [04-dispatcher-execution.md](04-dispatcher-execution.md) | Canonical calls reach `invokeBatch`/`invokeTool` and mutate state. |
| 5 | Round trip | [05-round-trip.md](05-round-trip.md) | Same canonical calls for the same model output; no renamed name reaches state. |
| 6 | Verifier | [06-verifier.md](06-verifier.md) | Hook exists in `ValidityVerifiers`; no production implementation. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Identical canonical calls settle identically. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed baseline-vs-renamed hash probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
