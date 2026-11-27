# Resilient-power and automation farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** (technical support strong, with hidden prerequisites) — persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified**, **committed-artifact**, or **historical**; nothing is **runtime-probed**.

## Technical support (source-verified)

The continuity loop has live callers end to end. `report_grid_outage` reaches `engine/power-system.ts#reportGridOutage` with a 1-30 day integer bound (`MAX_OUTAGE_DAYS=30`); `advancePowerNight` is called from `engine/automation.ts:638`, burns load-based fuel and posts one balanced ledger entry per outage night. `powerAvailable` checks generator usability, condition-derived infrastructure factor and installed load coverage. `buy_automation` and `service_automation` reach `engine/automation-assets.ts#buyAutomationAsset` (`tools/registry/operations.ts:860`) and `#serviceAutomationAsset` (`:904`) with duplicate/scale/cash caps and unique asset ids. `runNightAutomations` is called by `engine/scheduler/index.ts:1858`; `applyAutomationEffect` has live night callers. Carry-over is real: `autoResumeDecision` (carry-over.ts:502) is called at `scheduler/index.ts:1445,1526`, refuses to auto-resume `paused_operator`, cancels stale/window-closed orders with a priced sunk cost through `applyResumeCancel` (`:600`; callers at `index.ts:1788` and `tools/registry/scheduler.ts:353,1251`). NAV counts automation and sensor capital (`scoring.ts:588-589`). Support is partial because of the hidden installed-asset prerequisite and unvalidated outage cause.

## Economic viability (not verifiable from source)

No fixed-seed persona run; the published reference is a **committed-artifact** for the scripted driver only. Protected yield and avoided shrink are source mechanisms, not measured returns.

## Severity counts

Critical 0 · High 0 · Medium 2 · Low 1

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (technical) |
| 2 | Power | [stage-2-power.md](stage-2-power.md) | Partially functional |
| 3 | Automation rules | [stage-3-automation-rules.md](stage-3-automation-rules.md) | Fully functional (technical) |
| 4 | Carry-over | [stage-4-carry-over.md](stage-4-carry-over.md) | Fully functional (technical) |
| 5 | Capital and NAV | [stage-5-capital-and-nav.md](stage-5-capital-and-nav.md) | Partially functional |
| 6 | Failure drills | [stage-6-failure-drills.md](stage-6-failure-drills.md) | Fully functional (technical) |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **M-39-1:** `generatorUsable` (`power-system.ts:118-135`) requires an installed `automationAssets` entry whenever that seam exists, so a power record with fuel and auto-transfer but no asset silently provides no backup.
- **L-39-2:** `reportGridOutage` stores the caller's `cause` string verbatim (`:191`) with no validation.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
