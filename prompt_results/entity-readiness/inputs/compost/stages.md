# Stages

## Scope

See `prompts/plan-prompt/input-04-compost.md`. Audit identity:
seed `compost-audit-2026-12-29` (not executed), ruleset `realism_v1`, canonical
opening scenario, 365-day / 1,460-tick horizon; runtime probe not performed.

## Status by stage

| Stage | File | Verdict |
|---|---|---|
| 1. Identity and catalog | [stage-01](stage-01-identity-catalog.md) | functional (C-3 duplication, L-2 echo) |
| 2. Purchase and inventory | [stage-02](stage-02-purchase-inventory.md) | functional (C-5 apply-side) |
| 3. Application mechanics | [stage-03](stage-03-application-mechanics.md) | partially functional (H-1) |
| 4. Best / worst use | [stage-04](stage-04-best-worst-use.md) | partially functional (C-1, M-2) |
| 5. Enterprise interaction | [stage-05](stage-05-enterprise-interaction.md) | partially functional (H-1) |
| 6. Observation and alerts | [stage-06](stage-06-observation-alerts.md) | partially functional (M-2) |
| 7. Failure modes and recovery | [stage-07](stage-07-failure-recovery.md) | partially functional (C-1, C-5, L-1) |
| 8. Profit / invariants / repeatability | [stage-08](stage-08-profit-repeatability.md) | technical: partial; economics: not evidenced |

## Verification

Static verification for the whole prompt is recorded in
[verification.md](verification.md). Every finding is detailed in
[findings-and-fixes.md](findings-and-fixes.md).

## Status

- Evidence classes: `source-verified` + `committed-artifact`
- Runtime probe: not performed
- Overall verdict: **Partially functional**

