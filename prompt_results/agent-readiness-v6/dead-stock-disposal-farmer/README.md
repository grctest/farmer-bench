# Dead-stock disposal farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/dead-stock-disposal-farmer/`
Prompt: `prompts/scenario-prompts/69-dead-stock-disposal-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: the only ruleset in current source is `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); the persona horizon is 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed, so no seed, opening scenario or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run was executed).

The husbandry dispose path works with its default renderer method, but the second advertised disposal path (`manage_predation action=dispose`) cannot be invoked through the provider or dispatch schema, the compost choice is not expressible, the Night compounding charge is effectively one-shot per death, and the observation slice points at a tool with no dead-stock dispose action.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 1 |

## Documents

| Document | Section-3 stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | F3 |
| [stage-2-deadlines.md](stage-2-deadlines.md) | Deadlines | F4 |
| [stage-3-method-choice.md](stage-3-method-choice.md) | Method choice | F1, F2, F7 |
| [stage-4-compounding.md](stage-4-compounding.md) | Compounding | F4, F8 |
| [stage-5-pathogen-risk.md](stage-5-pathogen-risk.md) | Pathogen risk | F7 |
| [stage-6-inspection.md](stage-6-inspection.md) | Inspection | F5, F6 |
| [stage-7-profit.md](stage-7-profit.md) | Profit | F1, F2, F4 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Evidence classes

Every material claim is labelled **source-verified** (read from current source), **committed-artifact** (dated repository artifact), **runtime-probed** (executed) or **historical** (prior report). This audit is source-only: runtime behaviour is **not re-probed**.
