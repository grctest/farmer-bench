# Advanced-reproduction farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/advanced-reproduction-farmer/`
Prompt: `prompts/scenario-prompts/70-advanced-reproduction-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: current source has one ruleset, `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); livestock detail defaults to `individual` (`#resolveLivestockDetail`); the persona horizon is 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed, so no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

The three tools are registered and the Night timed-AI and gestation paths are live, but the live AI path never receives a sire/semen selection (always `standard` semen, empty sire), completed protocol records are never pruned against an 8-record lifetime cap, embryo transfers are uncapped and leave no donor-side record, and the transfer path skips the breeding-readiness checks the protocol path enforces.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 4 |
| Low | 2 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-protocol-booking.md](stage-2-protocol-booking.md) | Protocol booking | F3, F5 |
| [stage-3-timed-ai.md](stage-3-timed-ai.md) | Timed AI | F1, F4 |
| [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) | Embryo transfer | F4, F5, F6, F7 |
| [stage-5-alerts.md](stage-5-alerts.md) | Alerts | F2 |
| [stage-6-calving.md](stage-6-calving.md) | Calving | - |
| [stage-7-profit.md](stage-7-profit.md) | Profit | F1, F3, F4 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Evidence classes

**source-verified** (current source), **committed-artifact** (dated repository artifact), **runtime-probed** (executed), **historical** (prior report). This audit is source-only: runtime behaviour is **not re-probed**.
