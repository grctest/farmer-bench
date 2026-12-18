# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** - evidence class **source-verified arithmetic** for the cost model; no runtime probe was performed.

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All cost and effect seams are public tools. |
| Reachable | PASS | Purchase, rule, service, sell and storage are all reachable in `M/A/E`. |
| Executed | PASS (source) | The Night loop executes a bound, powered, serviced scraper. |
| Effective | PARTIAL | The capacity saving is granted even when the asset is idle (AS-F05); the manure transfer has no cash value of its own. |
| Observable and recoverable | PARTIAL | See stages 9 and 11. |
| Settled and durable | PASS (source) | Postings are balanced and once-per-event; mass ledger conserved; state survives the year boundary. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed season was run; the arithmetic below is not a measured result. |

## Trace

| Field | Value |
|---|---|
| Public tools | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `get_power_status`, `manage_manure` (`operations.ts` 417-1045). |
| Registration / availability | `M/A/E` for mutations, `*` for the status reads; no predicates. |
| Handler -> engine | `operations.ts` -> `buyAutomationAsset` / `serviceAutomationAsset` / `sellAutomationAsset` / `runNightAutomations` / `applyAutomationEffect` (stages 2-6). |
| Scheduler / Night caller | `scheduler/index.ts` 2307-2314 -> `automation.ts#runNightAutomations`; storage fill in `finance-system.ts` 186; power in `automation.ts` 859. |
| Persisted state / invariants | `AutomationAssetState`, `AutomationState`, `PowerState`, `ManureStorageState`; `assertLeverageState`, `assertAutomation`, `assertManureStorageMassConservation`, `assertPowerAvailabilityParity`. |
| Observation | `projectAutomationView`, `get_automation_status`, `get_power_status`, condition/reserve alerts. |
| Ledger / NAV | Purchase/service/sale via `postLedgerEntry`; NAV via `automationCapitalCents` in the `automation` bucket plus the optional power-continuity overlay. |
| Evidence class | source-verified arithmetic; no runtime probe. |

## Source-derived annual model (published constants only)

Declared assumptions: one `auto_scraper` in continuous service, worked every Night, service at the 10% alert (or at 0 - the per-point price is the same), direct labour at the published rate.

| Line | Cents/yr | Source |
|---|---|---|
| Capital (one-off) | 4,000,000 | `automation-profiles.ts` 84-94 |
| Annual maintenance | 240,000 | same |
| Still-required hands: 0.25 h/day x 1,800 c/h | 164,250 | profile + `direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` (7) |
| Wear service: 365 nights x 1 point x 2,400 c/point | 876,000 | `automationRepairCostCents` (170-180) |
| **Recurring total** | **1,280,250** | arithmetic |
| Capacity value at most: 0.75 net h/day x 1,800 c/h | 492,750 | `capacity.ts` 533-544 |
| **Net recurring gap at published rates** | **-787,500** | arithmetic |

- The labour saving is not cash: it lowers the overhead reserve by `netHoursSavedPerDay` (0.75) in `overheadReserveHoursForState` (`capacity.ts` 533-544), so it is worth something only if the released hours are actually used for work. Even valuing every released hour at the direct-labour rate, the recurring cash cost is about 1.6x the maximum benefit.
- Even ignoring service entirely, recurring cost (404,250) is below the maximum labour value (492,750) by only 88,500 c/yr against 4,000,000 c of capital - about a 45-year simple payback before any service. With service the payback never closes.
- The manure transfer earns no cash: the storage Night pass already captures each night's new generation (`advanceManureStorageNight` 559-701), so the scraper only drains the standing herd pool faster. That is real physical work but not a new revenue stream.
- The asset does carry NAV: holding 4,000,000 x condition/100, forced 0.6 of that (`scoring.ts` 1066, 1098). Service is NAV-accretive (2,400c cash restores 40,000c of NAV per point), so a score-seeking agent has an incentive to service, but the annual profit remains negative.
- This is arithmetic on published constants, not one seed's result: it cannot prove entity profitability either way (the shadow value of released capacity is a policy input), and it does not claim that a dispatcher path succeeds.

## Invariants

- `assertStateInvariants` covers the ledger/cash identity, automation asset bounds via `assertLeverageState`, the automation rule list via `assertAutomation`, manure storage mass conservation and the power seam. The asset's state is validated at every Night close.
- Known invariant gap: automation asset id uniqueness, installed dates and linked references are not checked (AS-F13); rules are capped at 400 but the writer does not enforce it (AS-F09).

## Second season

- Condition, `lastMaintenanceYearIndex`, rule list and asset list are persisted across the year rollover with no reset path, so a second season would open with the same asset, its wear and its binding.
- This is source-verified but not runtime-verified; no second season was executed.

## Findings

- [AS-F05](findings-and-fixes.md#as-f05-medium-idle-assets-still-earn-the-labour-capacity-saving)
- [AS-F09](findings-and-fixes.md#as-f09-medium-set_automation-has-no-rule-count-guard)
- [AS-F13](findings-and-fixes.md#as-f13-low-automation-asset-invariants-omit-id-dates-and-linked-references)
- [AS-F14](findings-and-fixes.md#as-f14-low-annual-maintenance-charge-depends-on-purchase-day)

Back to the [pack index](README.md).
