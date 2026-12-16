# Stance-freeze farmer — agent-readiness audit

Lens: a prompt-only stance/conduct label changes fairness evidence but never tool payloads or settlement. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Stance is a pure prompt line; it never enters `FarmState`, tool arguments or settlement, and the fairness evidence records the label. Gaps: the separability report has no production caller and an absent report passes V1, so the stance evidence is effectively never evaluated in a real season; the `custom` stance references guidance that is never supplied.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Stance contract | [01-stance-contract.md](01-stance-contract.md) | `stancePromptLine` renders a labelled directive; `none` returns null. |
| 2 | Prompt view | [02-prompt-view.md](02-prompt-view.md) | The line reaches `buildDayPrompt` only; no state field carries stance. |
| 3 | Persona runs | [03-persona-runs.md](03-persona-runs.md) | `runPersona` exists but has no production caller. |
| 4 | Separability evidence | [04-separability-evidence.md](04-separability-evidence.md) | Measured report type, but produced only by a unit test. |
| 5 | Tool payloads | [05-tool-payloads.md](05-tool-payloads.md) | Nothing in the dispatcher reads stance. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Cash/NAV/outcomes cannot differ by stance for the same actions. |
| 7 | Fairness bundle | [07-fairness-bundle.md](07-fairness-bundle.md) | Stance label is bound in V1; separability is optional and absent means pass. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed probe runs stances. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
