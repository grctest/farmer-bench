# Fairness knob pinning - fresh audit

- Prompt: `prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/`
- Evidence mode: **source-verified only**. No app, dispatcher probe, full suite or live provider was run (re-run rules); runtime behaviour is "not re-probed".

## Verdict

The V1 fairness gate does pin the five run knobs that change what a model sees and requires them non-null, and it does fail closed when the V1 evidence section is missing. But the pinning is entirely self-attested: no production code computes the fairness hashes or knobs from a season, the model list is not bound to the season's actual models, the "seed set" commitment is a single-seed commitment, and the standalone `assertFairnessSettings` helper is dead and weaker than the gate. Conditional V11/V12 disappear when their evidence is dropped rather than failing, and the V12 profile-parity verifier is never supplied.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 3 |
| Medium | 4 |
| Low | 2 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Design rationale and what an agent can discover |
| [02-knob-inventory.md](02-knob-inventory.md) | 2 | Knobs that change observations in a seeded run |
| [03-evidence-assembly.md](03-evidence-assembly.md) | 3 | Which knobs have pinned evidence sections |
| [04-fairness-evidence-shape.md](04-fairness-evidence-shape.md) | 4 | The `FairnessModelEvidence` record and exact pinned values |
| [05-coverage-check.md](05-coverage-check.md) | 5 | Comparing observing knobs to evidence sections |
| [06-missing-section-probe.md](06-missing-section-probe.md) | 6 | Dropping one evidence section: fail closed or disappear |
| [07-publication-attempt.md](07-publication-attempt.md) | 7 | Publishing incomplete fairness evidence through the CLI |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed year: is fairness pinning live or advisory |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: V1 is implemented and fail-closed for a missing section, but the evidence it pins is hand-authored and cannot be traced to a run.
- Economic: benchmark-instrument machinery, not farm economics; no 365-day claim is made because runtime was not re-probed.
