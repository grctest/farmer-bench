# Skid loader blade - individual-entity audit (fresh run)

Entity: `skid_loader_blade` (Skid loader blade, 2.1 m working width, 180,000c
new, 90,000c used, 4,800c/month lease, T1 `construct` loader attachment,
`grade` sub-task). Prompt: `prompts/plan-prompt/equipment-40-skid-loader-blade.md`.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partial** - identity, acquisition, configuration,
  construction completion, wear, service, resale and NAV have live source
  paths; the attachment-specific construct gate is unreachable from the
  public work-order surface and construct work is economically exploitable.
- Economic result: **Not established** - no fixed-seed 365-day run was executed
  (source-only audit; runtime not re-probed).

## Persona record

| Item | Value |
| --- | --- |
| Seed | `audit-slb-2` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line, barn and machine shed) |
| Horizon | 365 days / 4 phases per day |

## Stage index

| # | Stage | Document | Verdict |
| --- | --- | --- | --- |
| 1 | Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Pass |
| 2 | Acquisition and distinctness | [stage-02-acquisition-distinctness.md](stage-02-acquisition-distinctness.md) | Pass |
| 3 | Configuration and mount | [stage-03-configuration-mount.md](stage-03-configuration-mount.md) | Partial |
| 4 | Construction work enabled | [stage-04-construction-work.md](stage-04-construction-work.md) | Fail (exploitable) |
| 5 | Field conditions and wear | [stage-05-field-conditions-wear.md](stage-05-field-conditions-wear.md) | Partial |
| 6 | Service, repair and lay-up | [stage-06-service-repair-layup.md](stage-06-service-repair-layup.md) | Pass |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Partial |
| 8 | Resale and NAV | [stage-08-resale-nav.md](stage-08-resale-nav.md) | Pass |
| 9 | Failure modes and recovery | [stage-09-failure-modes-recovery.md](stage-09-failure-modes-recovery.md) | Partial |
| 10 | Profit, invariants and repeatability | [stage-10-profit-invariants-repeatability.md](stage-10-profit-invariants-repeatability.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 Critical, 2 High,
2 Medium, 1 Low. Method: [verification.md](verification.md).
