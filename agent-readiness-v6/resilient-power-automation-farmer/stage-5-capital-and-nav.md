# Stage 5: Capital and NAV — resilient-power-automation-farmer

## Stage verdict

Partially functional (capital posts real; capital buckets hidden from read tool — source-verified)

## Scope

`buy_automation`, `buy_sensor`, `get_nav_breakdown`: equipment/cash postings, condition-based residual value, sensor residuals, forced-liquidation haircuts and no pure-loss or double-count treatment.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `buy_automation`, `buy_sensor` (`infrastructure`/observability), `get_nav_breakdown` (`observe`, `*`) | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `assetKind`, `sensorKind`, `linkedId`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/cash/scale gates; `buyAutomationAsset` checks `SCALE_NOT_MET`/`INSUFFICIENT_FUNDS` | source-verified |
| Handler | `buyAutomationAsset` posts `equipment`/`cash` and installs generator; scoring reads condition via `automationCapitalCents`/`sensorCapitalCents` | source-verified |
| Engine mutation | Assets stored with `conditionPct`; NAV uses condition-proportional residual and a single condition write-down | source-verified |
| Scheduler / Night caller | `useAutomationAsset` wears one point per executed Night; `serviceAutomationAsset` restores it | source-verified |
| Persisted state / invariants | Automation/sensor/water-right buckets bounded by advanced-system and invariant checks | source-verified |
| Observation / alert | `get_automation_status` shows condition; `get_nav_breakdown` omits the capital buckets (M-39-2) | source-verified |
| Ledger / NAV / scoring | `computeNav`/`scoreFarmRun` include residuals at holding and haircut bases; `FORCED_LIQUIDATION_HAIRCUTS` prices them once | source-verified |

## Positive path

Purchasing a generator and soil probe posts capital once, raises NAV by condition-scaled residuals, and loses value gradually as assets wear without double-counting cash.

## Negative / guard path

A purchase with insufficient cash or unmet scale is rejected; `get_nav_breakdown` total reconciles but does not display the capital components (M-39-2).

## Exact source citations

- src/farmbench/engine/automation-assets.ts#buyAutomationAsset#serviceAutomationAsset#useAutomationAsset
- src/farmbench/engine/scoring.ts#automationCapitalCents#sensorCapitalCents#computeNav#FORCED_LIQUIDATION_HAIRCUTS
- src/farmbench/tools/registry/observability.ts#get_nav_breakdown

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-39-2 (Medium)** — Resilience capital buckets not exposed by the NAV read tool.
