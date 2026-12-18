# Stance-freeze farmer — agent-readiness audit (re-run, source-verified)

**Lens.** A prompt-only stance/conduct label changes fairness evidence but never tool payloads or settlement. **Persona.** An AI agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, with **no live model provider** and **no runtime probe** (operator cap). All findings are derived from current source and committed docs/artifacts.

**Verdict: NOT READY on the evidence half; READY on the settlement-freeze half.** The stance label is a genuine prompt-only conduct directive and is now persisted into the attempt manifest and pinned by V1 fairness. But the separability verdict that the lens says should change is never produced in a real season, never wired into the fairness bundle, and the gate passes when it is absent. The prescribed `runPersona` harness cannot vary stance at all, so "identical `--seed 1` runs across stances" is not expressible on the current public surface.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Stance contract | [01-stance-contract.md](01-stance-contract.md) | `stancePromptLine` is label-only; `none` returns null. `custom` is empty by construction. |
| 2 | Prompt view | [02-prompt-view.md](02-prompt-view.md) | Line reaches `buildDayPrompt` only, and is part of the prompt fingerprint — never `FarmState`. |
| 3 | Persona runs | [03-persona-runs.md](03-persona-runs.md) | `runPersona` has no stance input: persona = fixed script + fixed label. |
| 4 | Separability evidence | [04-separability-evidence.md](04-separability-evidence.md) | Real measurement exists, but has no production caller; shipped matrix measures `separable: false`. |
| 5 | Tool payloads | [05-tool-payloads.md](05-tool-payloads.md) | No dispatcher/tool/engine code reads stance; freeze holds, but is untested. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Cash/NAV/outcomes derive only from settled state; stance is manifest metadata. |
| 7 | Fairness bundle | [07-fairness-bundle.md](07-fairness-bundle.md) | Stance label is bound in V1/manifest; `separable` verdict is optional and absent means pass. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | The named probe cannot run; static conclusion: settlement frozen, evidence seam dead. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes.

## Design-doc basis

Read for this audit (non-test only): `lat.md/providers.md` (Fidelity and perturbation; Session loop; Prompt module), `lat.md/design-decisions.md` (Evidence over claims; Determinism first; Hash order), `lat.md/runner-internals.md`, `lat.md/runner-scripts.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/public-api.md`, `lat.md/provenance-integrity.md`, `lat.md/season-workflows.md`, `lat.md/scoring.md`, plus root `README.md`. Plans/, deferred/, `lat.md/tests/**` and `lat.md/.cache/**` were excluded as instructed.

## Evidence labels

- **source-verified** — read in this checkout (file + symbol + lines).
- **committed-artifact** — committed doc/test assertion used as a historical lead, not a fresh execution.
- **runtime-probed** — executed here: **none**. No test command, dispatcher probe, or live model provider was run.
- **historical** — prior report/core_plans finding used only to check what changed.

## Operator constraints honored

No tests were run; no subagents were spawned; no live provider/LLM API was called; no source, config, catalog or `lat.md` doc was modified. Only these ten report markdown files were written, all under this folder.
