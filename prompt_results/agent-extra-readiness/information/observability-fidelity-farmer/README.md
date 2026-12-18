# Observability-fidelity farmer — agent-readiness audit

Lens: **fidelity levels edit only the prompt view and never canonical state or tool payloads.** Persona: an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool surface, comparing views across `full|noisy|delayed|missing` and checking that identical calls settle identically.

**Verdict: CONDITIONAL / LENS FAILS AS LITERALLY STATED.** Canonical state and settlement are fidelity-independent (verified through live caller chains). However, **read-tool payloads are projected through the session fidelity level** and carry both fidelity-derived values and a literal `observability.level` field. Under the audit lens this is a defect; under the project's own documented contract (`tools.md#Observations`, `providers.md#Fidelity and perturbation`) it is intended. The two must be reconciled.

No runtime probe was executed (operator constraint); all findings are source-verified with live caller chains.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Canonical baseline | [01-canonical-baseline.md](01-canonical-baseline.md) | Opening `FarmState` is identical across levels; `observability` is dropped from the run-config override and never reaches cash/ledger/physics. |
| 2 | Prompt view | [02-prompt-view.md](02-prompt-view.md) | `buildDayPrompt` projects a cached canonical observation via `applyObservability`; the transform is a pure copy. |
| 3 | Observation build | [03-observation-build.md](03-observation-build.md) | `buildObservation` is canonical and level-blind; fidelity is applied only after it returns. |
| 4 | Tool payloads | [04-tool-payloads.md](04-tool-payloads.md) | **FAIL under the lens:** every read-tool payload is projected and discloses the fidelity level. |
| 5 | Alerts | [05-alerts.md](05-alerts.md) | No hidden canonical truth leaks, but `missing` can silently drop critical alerts on generic reads and `noisy` adds a phantom alert. |
| 6 | Round trip | [06-round-trip.md](06-round-trip.md) | State commits before projection; identical calls mutate identical state at every level. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Cash, NAV and outcome cannot depend on fidelity; no engine consumer reads the level. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic and replayable; `reportKey` is brute-forceable and `runScenario` reports contradictory level fields. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes.

## Evidence labels

- **source-verified** — read in this checkout, with symbol and line citations.
- **committed-artifact** — cited `lat.md` documentation or committed test.
- **runtime-probed** — none (operator forbade tests and live providers).
- **historical** — prior report in this folder, treated only as a lead.

## Design-doc basis

Read for this audit (non-test `lat.md` docs, as required): `providers.md#Fidelity and perturbation`, `tools.md#Observations`, `state-model.md`, `runner-internals.md`, `simulation.md`, `architecture.md`, `engine-support.md`, `information-programs.md`, plus root `README.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.
