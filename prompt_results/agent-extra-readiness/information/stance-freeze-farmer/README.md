# Stance-freeze farmer

Audit of the narrow lens: **a prompt-only stance/conduct label changes fairness evidence but never tool payloads or settlement**. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime status: **not re-probed**.

## Overall verdict

**Partially functional** (unchanged by the enhancement pass). The stance label is genuinely prompt-only and cannot reach tool payloads or settlement. However, the stance harness is not actually stance-driven: `runPersona` never passes a persona's stance into the session or prompt, and the separability report has no production caller that supplies it to the V1 fairness gate. The gate *can* consume it (`evaluateFairness`), but nothing in the production evidence path computes or supplies it.

Enhancement pass: 4 confirmed, 0 corrected, 0 invalidated, 0 new. All four findings still reproduce; fixes were refined (the persona harness is scripted, so stance must be exercised on the model-driven path, and the prompt hash already binds an applied stance). Runtime not re-probed.

## Technical vs economic result

- Technical: label isolation **passes**; stance evidence liveness **fails** (2 High findings).
- Economic: no stance path touches cash/NAV, so settlement is frozen by construction. Not re-probed at runtime.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [stage-1-stance-contract.md](./stage-1-stance-contract.md) | Label-only text, rules untouched. |
| 2 | [stage-2-prompt-view.md](./stage-2-prompt-view.md) | Reaches the prompt; no state mutation. |
| 3 | [stage-3-persona-runs.md](./stage-3-persona-runs.md) | Stance never applied by `runPersona`. |
| 4 | [stage-4-separability-evidence.md](./stage-4-separability-evidence.md) | Computed, but no production consumer. |
| 5 | [stage-5-tool-payloads.md](./stage-5-tool-payloads.md) | Stance never enters an envelope. |
| 6 | [stage-6-settlement.md](./stage-6-settlement.md) | Cash/NAV independent of stance. |
| 7 | [stage-7-fairness-bundle.md](./stage-7-fairness-bundle.md) | Label lands as a knob; separability does not land. |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Probe evidence not collected at runtime. |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).
