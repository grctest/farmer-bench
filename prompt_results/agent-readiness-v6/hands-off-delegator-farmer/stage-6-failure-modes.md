# Stage 6: failure modes

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Critical unreviewed failure | Night end_day | `advanceDelegationNight` fails critical unreviewed work | `runNightDomainPasses` calls once | Night domain pass | task status failed | notice | withheld pay | delegation.ts:379, labor-system.ts:678 | source-verified |
| Owner unavailable recovery | assign_task, delegate_work_order, rest_until_fit, hire_worker | Registered; dispatcher blocks owner capabilities | `isOwnerUnavailable`, `ownerRecoveryGuidance` | No resolver Night pass (D-02) | worker/task seams | alternatives in response | urgency premium | wellbeing-system.ts:418,494 | source-verified |
| Notices and non-destructive retry | get_notices | `noticeEnablingTool` maps codes to tools | No state mutation on blocked path | n/a | n/a | enabling tools named | n/a | observe-alerts.ts:2310 | source-verified |

## Complete source trace

`advanceDelegationNight` has exactly one Night caller in `labor-system.ts`, so critical unreviewed work fails closed once per Night. Owner-unavailable alternatives are observable and the urgency premium is published, but the emergency resolver itself is not Night-driven (D-02). Guard paths reject without mutation and name enabling tools through `noticeEnablingTool`.

## Stage findings

- D-02: no automatic Night cover resolution.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
