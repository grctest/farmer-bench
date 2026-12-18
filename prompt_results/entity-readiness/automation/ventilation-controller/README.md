# ventilation controller (ventilation_controller) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The core loop is source-wired end to end: profile, purchase/scale gate, `frost_heater` binding, powered Night execution, a real +0.5 herd-health effect, condition wear, service, power gating, observation and resale. One High defect sits in the adjacent power tool (`report_grid_outage` cannot receive its real arguments), plus Medium defects in argument-surface parity, rule scoping, per-asset execution visibility, labour accounting, annual maintenance timing, resale accounting and the unused ventilation/thermal seam. No Critical finding was verified. |
| Economic viability | **Not established.** Source-derived arithmetic for one 365-day season is marginal-to-negative unless the freed 0.5 h/day of capacity converts to margin: ~164,250c/yr of still-required labour, up to 120,000c/yr maintenance and 72,000-108,000c/yr of repair (or a much larger NAV decline if unserviced) against a health-NAV gain of ~0.5% of herd value per frost Night (break-even 240,000c opening herd value per wear point) and a capacity gain that is not cash. No fixed-seed season was run. |

One automation asset: `ventilation_controller` (1,800,000c capital, 120,000c/yr maintenance, 4 kW, 0.75 h/day saved, 0.25 h/day still required, 40-head minimum, rule `frost_heater`). Housing, weather, power and the herd are in scope only where the controller serves them.

## Probe parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `3` (the committed lens fallback seed; any fixed seed is equivalent for reproducibility) |
| Ruleset | `realism_v1` (the only ruleset) |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`): 60 layer head, 10,000,000c cash, no automation assets |
| Horizon | 365 days (1 crop year, 1,460 ticks) for the primary audit; 730 days for the second-season persistence check |
| Runtime probe | **None.** No operator authorization was supplied, so no dispatcher or season run was executed and no runtime behavior is claimed. |

## Stage index

Stage verdicts grade **technical support** (the exposed/reachable/executed/effective/observable/settled gates). The seventh gate, "repeatable and economical", needs an executed fixed-seed season; it is carried to stage 12 and is not claimed anywhere. No stage verdict asserts runtime success.

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Partially functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Fully functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Fully functional |
| 6 | [Condition decay and service](06-condition-service.md) | Fully functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Partially functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Partially functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Findings at a glance

| ID | Rank | One line |
|---|---|---|
| F-VC-01 | High | `report_grid_outage` can receive none of its real arguments: the provider schema prunes `days`, and `extend`/`cause` are rejected by the closed dispatch schema, so the documented extension path is unreachable. |
| F-VC-02 | Medium | The exported argument surface does not match the handlers: `buy_automation` prunes `linkedId` (and advertises an ignored `assetId`), and `set_automation` prunes `assetId`, which the Night advisory tells the agent to pass. |
| F-VC-03 | Medium | A rule's `herdId` never reaches the Night effect; an unlinked ventilation asset heals every non-range herd. |
| F-VC-04 | Medium | Per-asset `lastRun` in the automation observation never joins, because non-irrigation executions are keyed by rule id while the view looks up `asset:<id>`. |
| F-VC-05 | Medium | The net labour saving that reduces the overhead reserve is granted from ownership alone, regardless of condition, power or rule binding. |
| F-VC-06 | Medium | Annual maintenance is charged only on day 1 and is not pro-rated, so a day-1 purchase pays a full year at once and a later purchase pays nothing within a 365-day horizon. |
| F-VC-07 | Medium | `sell_automation` credits equipment by proceeds only: the remaining book basis and disposal loss are never written off. |
| F-VC-08 | Low | Night labour upkeep is debited to the `custom_work` income account instead of a labour expense account. |
| F-VC-09 | Low | `frost_heater` silently ignores the rule's `triggerPct`/`amount`; the frost threshold is a fixed 0 C constant. |
| F-VC-10 | Medium | The ventilation controller never touches the modelled airflow seam `herd.ventilationAirflowHours`, so it cannot relieve thermal load. |
| F-VC-11 | Low | The 40-head scale gate counts range herds the effect never targets, and a frost night with no eligible herd is a silent no-op. |
| F-VC-12 | Low | The worn-out alert code map still points at `buy_automation` while the alert row names `service_automation`. |
| F-VC-13 | Low | `serviceAutomationAsset` does not refresh the opt-in power-availability bucket after changing condition. |
| F-VC-14 | Low | `get_automation_status` omits the last Night execution log and reports raw generator kW as backup capacity. |
| F-VC-15 | Low | The unbound-rule advisory carries no structured enabling tool and has no notice-code mapping. |

Full detail, exact fixes and paired regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with evidence class, exact file/symbol fix and positive/negative regression scenarios.
- [verification.md](verification.md) - evidence classes, corpus and sources inspected, probes, limits.
