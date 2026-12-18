# auto feeder (`auto_feeder`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The engine loop is largely real: profile, scale gate, rule binding, powered Night execution, a 2 kg/head feed draw from inventory into the herd reserve, condition wear, pro-rated service, power gating, observation, NAV and resale all exist in source. But the provider-facing `buy_automation` schema omits `linkedId`, which `buyAutomationAsset` requires for `auto_feeder` (Critical: an agent cannot buy one through the advertised contract). `report_grid_outage`'s provider schema omits `days`, so the outage/recovery tool is unusable (High). Five Medium defects remain: labour credit for unbound or worn assets, upkeep double-charging, species-agnostic feed quantity, `set_automation` hiding `assetId`, and no grid-energy cost. |
| Economic viability | Not established, and negative on published arithmetic. Repair wear (1,800¢/night) exactly cancels the net saved labour (1 h × 1,800¢/h), so the 180,000¢/yr maintenance and the 2,500,000¢ capital are unrecovered while the asset executes. The only positive case is the labour-credit defect (an idle asset earns saved hours with no wear). No fixed-seed 365-day run was executed. |

One automation asset: `auto_feeder` (2,500,000¢ capital, 180,000¢/yr maintenance, 3 kW, 1.5 h/day saved, 0.5 h/day still required, 40-head minimum, rule `auto_feeder`). The herd, feed inventory and power seam are in scope only as the feeder serves them.

**Evidence classes:** every claim below is **source-verified** from the current tree unless labelled otherwise. No runtime probe was performed: this is a source-first audit and it never claims that a dispatcher path succeeds. The one static probe reads the assembled provider schemas from `providerVisibleTools()`; it is not a dispatcher call.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Partially functional — Critical schema blocker |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Fully functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Fully functional |
| 6 | [Condition decay and service](06-condition-service.md) | Fully functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Fully functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Fully functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (1 Critical, 1 High, 5 Medium, 8 Low) with exact fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.

## Finding summary

| ID | Severity | Title |
|---|---|---|
| AF-C1 | Critical | `buy_automation` provider schema omits `linkedId`, so `auto_feeder` cannot be bought |
| AF-H1 | High | `report_grid_outage` provider schema omits `days` (and `cause`/`extend`), so outages cannot be reported |
| AF-M1 | Medium | Labour saving is credited for unbound or worn-out assets that never execute |
| AF-M2 | Medium | Annual maintenance and pro-rated repair both charge the same 180,000¢ profile |
| AF-M3 | Medium | `AUTO_FEED_KG_PER_HEAD = 2` is species-agnostic with no need check or reserve cap |
| AF-M4 | Medium | `set_automation` provider schema omits `assetId` although the handler and the advisory use it |
| AF-M5 | Medium | Automation load draws no grid-electricity cost |
| AF-L1 | Low | A stale herd link silently idles the feeder with no advisory or `herd_missing` reason |
| AF-L2 | Low | Last-execution readouts miss rule-bound runs; `get_automation_status` has no last-execution field |
| AF-L3 | Low | Advisory/power notices carry no structured `enablingTool`; the worn-out fallback map says `buy_automation` |
| AF-L4 | Low | Buying with an unknown herd id returns `SCALE_NOT_MET` instead of `UNKNOWN_ID` |
| AF-L5 | Low | Declared automation-tool arguments are silently ignored (e.g. `assetId` on `buy_automation`) |
| AF-L6 | Low | `get_power_status` always advertises `settle_power_export` as the enabling tool |
| AF-L7 | Low | Checked-in automation tests encode the pre-`linkedId` purchase contract and the unbound labour credit |
| AF-L8 | Low | Annual maintenance and labour upkeep post without a cash gate or a pre-charge alert |
