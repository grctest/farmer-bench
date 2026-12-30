# 7. Power and load

## Scope

The 2 kW scraper load, the grid/generator availability gate, a grid outage with
insufficient backup, and whether the agent can see load and the next enabling
tool.

## Source trace

- **Rated load:** `installedAutomationLoadKw` (`power-system.ts:194`) sums
  `AUTOMATION_POWER_KW[asset.kind]` over serviced assets
  (`conditionPct > 0`). `automationLoadKw` (`automation-assets.ts:297`) is a
  thin read over it, so one serviced `auto_scraper` contributes 2 kW.
- **Availability:** `generatorUsable` (`power-system.ts:165`) requires a power
  seam with `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, a
  non-failed generator (`generatorInfrastructureFactor > 0`), and a healthy
  transfer switch (or healthy infrastructure generator). `powerAvailable`
  (`power-system.ts:268`) returns `true` when the grid is up; when the grid is
  down it requires `generatorUsable(state)` and
  `generatorKw × generatorInfrastructureFactor >= installedAutomationLoadKw`.
  `automationLoadWithinBackup` (`automation-assets.ts:305`) delegates to
  `powerAvailable`, so the Night rule gate and the status read share one
  decision.
- **Night gate:** in `runNightAutomations`, a bound scraper with unmet power
  records `{ applied: false, reason: 'power_unavailable' }` and emits one
  `POWER_UNAVAILABLE` notice per Night. The notice text names both the fuel
  path and `buy_automation`; its structured `enablingTool` is always
  `refuel_generator`.
- **Outage lifecycle:** `report_grid_outage` (`operations.ts:996`, phase `*`,
  `schemaWithExtraArgs` admitting `days` 1–30, `cause`, `extend`) sets the grid
  down for a bounded number of nights; `advancePowerNight` (`power-system.ts:427`)
  decrements the outage, burns generator litres on a carried outage, posts the
  fuel cost and restores the grid when the count reaches zero. The outage is
  therefore visible to the next Night's `powerAvailable` call.
- **Status/observation:** `get_automation_status` publishes `totalLoadKw`,
  `backupCapacityKw`, `loadWithinBackup` and `backupCoversLoad`;
  `get_power_status` (`operations.ts:1045`, phase `*`) publishes
  `power`, `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`,
  `lowReserveAlert` (`lowGeneratorReserveAlert`), `lastNightExecutions` and a
  standalone export quote. `projectAutomationView` in `observe-views.ts` also
  publishes `powered` per asset and `totalLoadKw`/`backupCapacityKw`.
- **Paused assets:** `pausedAutomationAssetsForState`
  (`automation-assets.ts`) lists exactly the serviced assets whose power is
  unmet, using the same `automationLoadWithinBackup` gate.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Serviced scraper load is 2 kW | source-verified | `automation-profiles.ts#AUTOMATION_POWER_KW`; `power-system.ts#installedAutomationLoadKw` |
| Grid-up grants power; grid-down checks usable generator capacity | source-verified | `power-system.ts#powerAvailable`, `#generatorUsable` |
| Insufficient backup yields `power_unavailable` at Night | source-verified | `automation.ts#runNightAutomations` power branch |
| Outage is bounded, consumes fuel and clears | source-verified | `power-system.ts#reportGridOutage`, `#advancePowerNight` |
| Status exposes load and backup capacity | source-verified | `get_automation_status`; `get_power_status` |
| Blanket `refuel_generator` hint is misleading when no generator exists | source-verified | `automation.ts` `POWER_UNAVAILABLE`; `get_power_status` `enablingTool` |

## Finding carried in this stage

**AS-L3 (Low) — power recovery hint is unconditional.** `POWER_UNAVAILABLE`
sets `enablingTool: 'refuel_generator'` even when `generatorKw === 0` or
`autoTransfer === false`, where the actual next tool is `buy_automation` (or a
generator infrastructure asset). `get_power_status` returns
`enablingTool: 'settle_power_export'` at top level regardless of outage state.
The message does mention `buy_automation` and `refuel_generator`, so the agent
can still recover from the text. See [findings-and-fixes.md](findings-and-fixes.md).

## Judgement

**Functional.** A 2 kW scraper is gated by `powerAvailable`; a grid outage
without sufficient usable backup prevents execution and emits a specific
non-destructive refusal with an actionable notice. The hint mismatch is Low.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (Low hint gap)
