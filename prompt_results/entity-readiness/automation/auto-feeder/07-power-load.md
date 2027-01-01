# 7. Power and load

## Scope

3 kW load gating against grid or generator, the outage path, and whether the
agent can see load and the next enabling tool.

## Source trace

- Rated load: `AUTOMATION_POWER_KW.auto_feeder = 3` (from
  `AUTOMATION_ASSET_PROFILES.auto_feeder.powerKw`).
  `installedAutomationLoadKw(state)` sums only assets with `conditionPct > 0`;
  `automationLoadKw` delegates to it.
- `powerAvailable(state)` (`power-system.ts`):
  - no `extendedSystems.power` seam → `true` (default farms are not
    power-gated);
  - grid up → `true`;
  - grid down → `generatorUsable(state)` and
    `generatorKw × generatorInfrastructureFactor(state) >=
    installedAutomationLoadKw(state)`.
- `generatorUsable` requires `autoTransfer`, `generatorKw > 0`,
  `generatorFuelL > 0`, a healthy infrastructure generator factor, and a
  purchase transfer switch with `conditionPct > 0` (or a healthy registered
  infrastructure generator).
- `automationLoadWithinBackup(state)` returns `powerAvailable(state)` — the
  single availability decision, not a separate raw-capacity check.
- `runNightAutomations` skips a rule whose asset is present but unpowered:
  execution `{ applied: false, reason: 'power_unavailable' }` plus one
  `POWER_UNAVAILABLE` notice (message: refuel the generator or buy_automation;
  structured `enablingTool: 'refuel_generator'`).
- Outages: `report_grid_outage` (1–30 days, `extend` supported) sets
  `gridUp:false` and `outageDaysRemaining`; the event system also seeds storm
  and 0.20/yr grid outages; `advancePowerNight` runs after rule evaluation and
  decrements the outage, burning generator fuel per night and posting fuel cost
  via `fuelDeliveryCostCents`. When fuel hits zero an
  `OUTAGE_FUEL_EXHAUSTED` notice names `refuel_generator`.
- Observation: `get_power_status` publishes `available`, `generatorKw`,
  `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`,
  `lowReserveAlert` (with `enablingTool: 'refuel_generator'`),
  `lastNightExecutions` and `enablingTool: 'settle_power_export'`.
  `projectInfrastructureView` publishes `installedAutomationLoadKw`,
  `pausedAutomation`, `pausedAutomationAssetIds` and per-asset `criticalLoads`
  with `powered`.

## Finding AF-L3 (Low) — misleading power enabling tool

The asset-level `POWER_UNAVAILABLE` notice always sets
`enablingTool: 'refuel_generator'`, even when the farm has no generator at all
(where the correct next tool is `buy_automation` for a
`generator_auto_transfer`). The message text does mention `buy_automation`,
and `get_power_status` has no outage-specific recovery hint (its top-level
`enablingTool` is `settle_power_export`, an export action). This is agent
friction, not a broken gate.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `auto_feeder` draws 3 kW from the profile | source-verified | `automation-profiles.ts#AUTOMATION_POWER_KW`, `AUTOMATION_ASSET_PROFILES` |
| Grid up or sufficient generator ⇒ available; otherwise false | source-verified | `power-system.ts#powerAvailable`, `#generatorUsable` |
| Load counts only serviced assets | source-verified | `power-system.ts#installedAutomationLoadKw` |
| Outage with insufficient backup ⇒ `power_unavailable` | source-verified | `automation.ts#runNightAutomations` power branch |
| Outage burns fuel, exhausts reserve with a notice | source-verified | `power-system.ts#advancePowerNight` |
| Agent can see load and paused assets | source-verified | `operations.ts` `get_power_status`; `observe-views.ts#projectInfrastructureView` |
| Recovery hint is `refuel_generator` even without a generator (AF-L3) | source-verified | `runNightAutomations` `POWER_UNAVAILABLE` notice |

## Judgement

**Functional with a Low hint defect (AF-L3).** The 3 kW gate works as
specified and a grid outage without adequate backup produces
`power_unavailable` with no feed draw. The recovery tool hint is not always the
correct purchase path.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional; Low hint defect (AF-L3)

**Post-remediation (2026-12-30):** AF-L3 implemented — `powerRecoveryToolForState`
derives the recovery tool: `buy_automation` without a generator/transfer
switch, `refuel_generator` on a dry reserve, `get_power_status` otherwise;
`get_power_status` publishes the same conditional hint. Verified by
`tests/unit/engine/auto-feeder-readiness.test.ts`.
