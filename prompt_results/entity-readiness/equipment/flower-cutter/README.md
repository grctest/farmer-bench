# Flower cutter - individual-entity audit (fresh run)

Entity: `flower_cutter` ("Flower cutting bar and bunching wagon"), T1 mower,
tractor-mounted, 55 hp required, 2.4 m width, 2.5 ac/h, 850,000c new /
450,000c used / 19,000c month lease, capabilities `harvest` + `cut_flowers`,
crop scope exactly `[cut_flowers, sunflower_flowers]`, 7-day lead.
Prompt: `prompts/plan-prompt/equipment-42-flower-cutter.md`.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partial** - the cutter exists, can be bought or leased,
  can be bound for flower harvest, and the flower harvest settlement books
  grade, a bunch lot, cooler gate and per-cut crew labour. The advertised
  `cut_flowers` work-order operation is a no-op shell, the cooler *capacity*
  gate is advisory only, and the settled operation requires the generic
  `machine_operator` specialty rather than the flower-cutting specialty.
- Economic result: **Not established** - source-only audit, no fixed-seed run
  (runtime not re-probed).

## Persona record

| Item | Value |
| --- | --- |
| Seed | `audit-fc-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line, barn and machine shed) |
| Horizon | 365 days / 4 phases per day |

## Stage index

| # | Stage | Document | Verdict |
| --- | --- | --- | --- |
| 1 | Identity, catalog and discovery | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Pass |
| 2 | Acquisition, lease, lead, used condition | [stage-02-acquisition.md](stage-02-acquisition.md) | Pass |
| 3 | Crop scope and no-combine fallback | [stage-03-crop-scope-no-combine.md](stage-03-crop-scope-no-combine.md) | Partial |
| 4 | Crew operability and per-cut labour | [stage-04-crew-operability-labour.md](stage-04-crew-operability-labour.md) | Partial |
| 5 | Field conditions | [stage-05-field-conditions.md](stage-05-field-conditions.md) | Pass |
| 6 | Settings and calibration | [stage-06-settings-calibration.md](stage-06-settings-calibration.md) | Partial |
| 7 | Operation, capacity, buffers, refuel | [stage-07-operation-capacity-buffers-refuel.md](stage-07-operation-capacity-buffers-refuel.md) | Partial |
| 8 | Wear, service and breakdown | [stage-08-wear-service-breakdown.md](stage-08-wear-service-breakdown.md) | Pass |
| 9 | Repair and parts | [stage-09-repair-parts.md](stage-09-repair-parts.md) | Pass |
| 10 | Winter lay-up and cold start | [stage-10-winter-layup-cold-start.md](stage-10-winter-layup-cold-start.md) | Pass |
| 11 | Interaction with crop and enterprise | [stage-11-crop-enterprise-interaction.md](stage-11-crop-enterprise-interaction.md) | Partial |
| 12 | Resale, auction and NAV | [stage-12-resale-auction-nav.md](stage-12-resale-auction-nav.md) | Pass |
| 13 | Failure modes and recovery | [stage-13-failure-modes-recovery.md](stage-13-failure-modes-recovery.md) | Partial |
| 14 | Profit, invariants and repeatability | [stage-14-profit-invariants-repeatability.md](stage-14-profit-invariants-repeatability.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 1 High, 2 Medium,
1 Low. Method: [verification.md](verification.md).
