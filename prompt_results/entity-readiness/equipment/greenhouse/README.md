# The greenhouse manager (`greenhouse`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The field seam (`field.greenhouseClimate`), provider-visible `manage_greenhouse` tool, setpoints, Night advance, humidity/degree-hour disease pressure, scouting, beneficial releases, protected-cultivation structures, storm/flood exposure, repair, resale/auction and recovery are **source-verified** and live. Two advertised capabilities are broken or drifted: a failed heater cannot freeze a crop (the crop-kill gate ignores the climate seam), and the published disease factor disagrees with the settled factor. |
| Economic viability | **Not established.** A fixed-seed 365-day greenhouse cycle was not executed. Published constants (6,000,000c greenhouse capital, 400/800/2,400c per-night mode energy × weather multiplier, 1,000c scouting, 1,800–2,600c/acre beneficials, 2,500c service, 1,500c residual, 1.35 protected yield factor) show real costs and a real quality lever, but do not prove a profitable greenhouse season. |

One field seam managed through `manage_greenhouse`, plus separate protected-cultivation structures in their own asset model. Transplants and produce are in scope only where the greenhouse/nursery produces them. **No runtime probe was performed** (dispatcher probe not authorized); no `bun test` or live provider was used. Dynamic dispatcher success is not claimed anywhere.

Findings by severity: **Critical 0, High 1, Medium 3, Low 2** (6 total).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Capability and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst conditions](03-field-conditions.md) | Partially functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter, cold and storm exposure](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with crops, livestock and storage](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, probe limits and "Resolved since prior audit".
