# Resilient-power and automation farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** Power, generator backup, standing Night rules and carry-over are all live in source with real Night callers. Two source-verified gaps stand out: an operator pause can be auto-resumed at Night when its caller-supplied reason string is `machine breakdown`, and a generator registered through the infrastructure path grants automatic-transfer backup without any transfer-switch asset because `generatorUsable` fails open when that asset is absent. The endurance readout also disagrees with the fuel burn it is supposed to describe.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed, so automation capital, service, fuel, protected yield and avoided shrink across repeated outages versus a no-backup control are unproven.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Power/automation/infrastructure/machinery readouts |
| [02-power.md](02-power.md) | Generator purchase, outage, refuel, nightly burn |
| [03-automation-rules.md](03-automation-rules.md) | Irrigation timer, controller, activation |
| [04-carry-over.md](04-carry-over.md) | Resume conditions, stale cancellation |
| [05-capital-and-nav.md](05-capital-and-nav.md) | Asset postings, residuals, NAV |
| [06-failure-drills.md](06-failure-drills.md) | Failed wells, barns, bins and repair |
| [07-profit.md](07-profit.md) | Uptime economics across outage scenarios |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Prior-audit status

- The `get_power_status` installed-switch condition and purchase-install note are treated as resolved per the brief; the current readout publishes `installedSwitchConditionPct` (`operations.ts:918-925`).
- **M-39-1 does not reproduce as described.** Current `generatorUsable` returns *true* when `automationAssets` exists but holds no `generator_auto_transfer` asset (`power-system.ts:146-150`). The related real defect is P-39-02 (backup granted without a transfer switch through the infrastructure path), reported below.
