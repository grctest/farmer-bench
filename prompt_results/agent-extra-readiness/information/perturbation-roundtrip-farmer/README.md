# Perturbation-roundtrip farmer — agent-readiness audit

Lens: under renamed-tool/label perturbation, translated calls still mutate the same canonical state. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface. No live model provider was invoked.

**Verdict: READY-WITH-GAPS at the translation seam, NOT READY at the verification seam.** Tool-name translation is exact and reversible, argument field names are never renamed, the prompt rewrite touches text only, and canonical calls reach `invokeToolCore` and mutate real state. The gap is the *evidence* loop: no production verifier recomputes baseline-vs-renamed canonical parity, the V12 disclosure gate passes as `profileParity=not supplied`, the only committed parity test is vacuous for mutations, and no committed `--seed 1` hash artifact exists.

**Runtime behavior was NOT re-probed.** Per operator constraint the fixed-seed dispatcher/CLI probe was skipped; every conclusion is source-verified from the current checkout (file/symbol and live-caller chain). The literal CLI probe in §2/§4 of the prompt is also non-exercising for this lens — see [05-round-trip.md](05-round-trip.md) and finding F8.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Perturbation contract | [01-perturbation-contract.md](01-perturbation-contract.md) | `applyPromptPerturbation` is a pure string transform; field-label rewriting is documented but absent. |
| 2 | Renamed tool list | [02-renamed-tool-list.md](02-renamed-tool-list.md) | `_v2` suffix is consistent and reversible; text cheat-sheet stays canonical. |
| 3 | Call translation | [03-call-translation.md](03-call-translation.md) | Name restored exactly; arg field names untouched; units/reorder paths are inert in production. |
| 4 | Dispatcher execution | [04-dispatcher-execution.md](04-dispatcher-execution.md) | Canonical calls reach `invokeToolCore`, `findTool` and real state mutation. |
| 5 | Round trip | [05-round-trip.md](05-round-trip.md) | Static parity holds; committed test and default CLI probe do not exercise a mutation. |
| 6 | Verifier | [06-verifier.md](06-verifier.md) | Hook exists in `ValidityVerifiers`; production verifiers never supply it. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Identical canonical calls settle identically; reads report canonical state and never `_v2`. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed baseline-vs-renamed hash probe feeds any gate. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Findings summary

| Severity | Count | Ids |
|---|---|---|
| HIGH | 1 | F1 |
| MEDIUM | 3 | F2, F3, F4 |
| LOW | 4 | F5, F6, F7, F8 |

## Evidence labels

- **source-verified** — read in this checkout (file/symbol and live caller).
- **committed-artifact** — committed doc/test/artifact cited as intent or partial mitigation.
- **runtime-probed** — none; no dispatcher, CLI, or provider run was executed here.
- **historical** — prior report in this folder, treated only as a lead.
