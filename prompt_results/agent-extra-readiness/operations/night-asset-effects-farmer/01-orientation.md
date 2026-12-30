# 01 — Orientation

**Question:** does the agent see automation profiles, power status and service
state before each Night?

**Result:** **Partial — works.** Every automation surface is exposed and
readable, but power is unmodelled on a fresh farm and the Night-pass log is
only in two of the three read surfaces.

## What the agent can see

- `get_automation_status` (`src/farmbench/tools/registry/operations.ts:940`)
  exposes on one call: `rules`, `ruleAssets` (from
  `automationRuleAssets`, `automation-assets.ts:812`), `assetEffects`
  (`AUTOMATION_ASSET_EFFECTS`, `automation-assets.ts:786`), `exchange`
  (`AUTOMATION_EXCHANGE_CAPABILITIES`, `automation-assets.ts:836`), `assets`
  with `conditionPct`, `serviceDue`, `wornOut` and `enablingTool`,
  `profiles` (`AUTOMATION_ASSET_PROFILES`), `totalLoadKw`,
  `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `labour`
  (`automationLabourHoursForState`, `automation-assets.ts:437`), `service`
  (`automationServiceObservation`, `automation-assets.ts:725`),
  `conditionAlerts` (`automationAssetConditionAlerts`,
  `automation-assets.ts:844`) and `security`.
- `get_power_status` (`operations.ts:1045`) exposes `power`, `available`,
  `generatorKw`, `generatorFuelL`, `autoTransfer`,
  `installedSwitchConditionPct`, `lowReserveAlert`, export quote and
  `lastNightExecutions` (the Night-pass log).
- `buildObservation` exposes `infrastructure.automation`
  (`projectAutomationView`, `observe-views.ts:3866`) with the rule list,
  assets, `powered`, `ruleBound`, `lastRun`, catalogue and `lastNight`, and
  `infrastructure.power.pausedAutomation` /
  `pausedAutomationAssetIds` (`observe-views.ts:4187`, from
  `pausedAutomationAssetsForState`, `automation-assets.ts:335`).
- Phase gate: the mutation tools (`buy_automation`, `sell_automation`,
  `service_automation`, `set_automation`) are `M/A/E`; the read tools are `*`.
  An agent sees the fleet before the Evening commit and reads the Night
  evidence at the next Morning.

## What is missing or ambiguous

1. **Fresh farms have no power seam.** `powerAvailable`
   (`power-system.ts:268`) returns `true` when `extendedSystems.power` is
   `undefined`, so a seed-1 farm starts with `power: null, available: true`
   (`probe-06` and `get_power_status` on a fresh run). The agent gets a positive
   availability reading without any grid, generator or fuel record and cannot
   tell "power is fine" from "power is not modelled". The profile is an
   optional/additive seam by design, but the status payload does not say so.
2. **The Night-pass log is not in `get_automation_status`.** Its `data` keys are
   `rules,ruleAssets,assetEffects,exchange,assets,profiles,totalLoadKw,
   backupCapacityKw,loadWithinBackup,backupCoversLoad,labour,service,
   conditionAlerts,security` — no `lastNight`. An agent that only calls the
   automation tool cannot see which rule/asset executed last Night; it must
   call `get_power_status` or read the observation. `projectAutomationView`
   already builds `lastNight`, so the status tool is the outlier.
3. **The log has no wear field.** Each execution carries
   `{ruleId, kind, applied, reason}`; "one wear charge" is only inferable by
   diffing `conditionPct` between observations. There is no per-Night wear
   stamp on the asset or the execution record.
4. **Profiles reference.** The prompt cites
   `automation-assets.ts#AUTOMATION_ASSET_PROFILES`; the live definition is
   `automation-profiles.ts:58` and `automation-assets.ts` re-exports it at
   lines 31–37. No dead symbol — the anchor resolves through the re-export.

## Evidence

- `source-verified`: `operations.ts:940–990`, `automation-assets.ts:786–860`,
  `observe-views.ts:3866–3945`, `power-system.ts:268–277`,
  `lat.md/scheduler.md#Capital automation`.
- `runtime-probed`: `probes/probe-06-observation.seed1.ts` +
  `.out` (outage view: `pausedAutomation` / `powered: false`), and the fresh-run
  `get_power_status` / `get_automation_status` calls in
  `probes/probe-02-buy-bind-night.seed1.ts`.

