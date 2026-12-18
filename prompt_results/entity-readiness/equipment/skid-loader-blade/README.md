# skid_loader_blade (Skid loader blade) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The attachment is source-wired end to end as a distinct T1 `construct` machine: catalog identity, new/used/lease acquisition, self-propelled configuration with the 0.5 h / 8 kph mount switch, attachment-scoped construct binding, wear/weather/fuel, service/repair/lay-up, observation, auction resale, lien gates and NAV all have live callers. One core-loop defect remains: construct condition gain is a flat 10 points per completed order, not priced by work performed. |
| Economic viability | **Not verifiable** without a runtime probe (no dispatcher run was performed). Source-derived arithmetic shows a used-blade purchase mints about 39,150¢ of NAV against a 90,000¢ price, and the flat construct gain lets a minimal order restore 10 structure-condition points regardless of hours, fuel or load. |

## Persona and scope (recorded for every stage)

- **Fixed seed:** `3` (the reference fallback seed). **Ruleset:** `standard` (no opt-in power/availability flags).
- **Opening scenario:** fresh opening farm; agent acquires `skid_loader_blade` (new 180,000¢ / used 90,000¢; lease 4,800¢/month), configures it with `subTask: grade`, binds it to a `construct` work order on a structure, refuels, maintains, lays up for winter and resells.
- **Horizon:** 365 crop-year days, 4 phases/day, 1,460 ticks; a second-year persistence check is described but not executed.
- **Runtime:** **not re-probed.** No fixed-seed dispatcher probe and no tests were run per operator instruction. Findings are **source-verified** (or **historical** where they cite the prior pack); no claim of runtime success is made.

## Stage index (section 3 of the prompt)

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity and catalog](01-identity-catalog.md) | Fully functional |
| 2 | [Acquisition and distinctness](02-acquisition-distinctness.md) | Partially functional (economic finding BLF-USED-NAV) |
| 3 | [Configuration and mount](03-configuration-mount.md) | Fully functional |
| 4 | [Construction work enabled](04-construction-work.md) | Partially functional (Critical EQ-C1) |
| 5 | [Field conditions and wear](05-field-conditions-wear.md) | Fully functional (Low BLF-FUEL-CATALOG drift) |
| 6 | [Service, repair and lay-up](06-service-repair-layup.md) | Fully functional |
| 7 | [Observation and alerts](07-observation-alerts.md) | Fully functional |
| 8 | [Resale and NAV](08-resale-nav.md) | Fully functional (economic caveat BLF-USED-NAV) |
| 9 | [Failure modes and recovery](09-failure-modes-recovery.md) | Fully functional |
| 10 | [Profit, invariants and repeatability](10-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, inspected sources, probe status and limits.

## Findings summary

Critical 1 · High 0 · Medium 1 · Low 1. See [findings-and-fixes.md](findings-and-fixes.md).
