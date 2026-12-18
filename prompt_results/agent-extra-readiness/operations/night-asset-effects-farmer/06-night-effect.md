# Stage 6 — Night effect

**Question:** does `applyAutomationEffect` apply the effect exactly once per night?

**Evidence:** source-verified (contract in `lat.md/scheduler.md#Capital automation`, `lat.md/scheduler.md#Standing night automations`, `lat.md/machinery-labor.md#Automation and energy entities`).

## What works

- **One call per asset per Night.** `automation.ts#executeAutomationAsset` calls `applyAutomationEffect` once (`:236-242`); the `wornAssets` Set in `runNightAutomations` guarantees a single execution per asset across the rule loop and the asset sweep. Live caller chain: `facade.ts#endPhase` → `tick.ts#runTick` → `systems.ts#createStandardSystems` → `scheduler/index.ts#createSchedulerSystem.run` (Night only) → `runNightAutomations` → `executeAutomationAsset` → `applyAutomationEffect`.
- **Seven kinds write settled state**, through existing seams rather than notices:
  - `auto_feeder` → inventory draw + herd `feedReserveKg`/value (with feed-safety holds);
  - `egg_collector` → `AUTO-EGG-...-<year>-<day>` lot + ledger + food-safety stamp;
  - `robotic_milker` → milking clock stamp, which the gated `collect` path reads (`livestock.ts` advertises "milking_parlor machine or serviced robotic milker");
  - `auto_scraper` → `removeManureFromPool` + storage mass ledger;
  - `ventilation_controller` → confinement `healthPct` on a frost night only;
  - `irrigation_controller` → `field.pivotUniformityPct`, consumed by `water-rights.ts#pivotUniformityFactor` at irrigation settlement;
  - `grain_dryer_controller` → dried lots + once-keyed fuel ledger, bounded to one night window.
- **Two kinds are notice-only** (`AUTOMATION_ASSET_EFFECTS`): `security_camera` and `generator_auto_transfer`. The camera's real value is indirect: `automation-assets.ts#installedSecurityCameras` feeds `farm-security.ts#theftDeterrenceFactor` → `finance/transfers-night.ts#theftNight`; the generator's value is installed at purchase by `power-system.ts#installGenerator` and exercised on a carried outage by `advancePowerNight`.
- **No-op discipline.** `NO_OP_EFFECT_CODES` (`:150-164`) prevents idle no-state-change effects from wearing the asset; `didWork` requires real state change or a non-no-op note.
- **Idempotent writers.** Egg lot id is day-keyed; dryer uses a once-keyed ledger entry; annual maintenance is stamped per year; notices use `uniqueNoticeId`.

## What is broken / missing for an agent

- **Notice-only camera still wears.** `didWork` counts `AUTOMATION_SECURITY_MONITORED` when `powerAvailable(state)` is true (`:247-256`), so a powered, serviced camera loses one condition point per night although `applyAutomationEffect` changes no state. The generator half of this gap is closed: it only wears on a `carriedOutage` night (`:244-245`, `:254`), not on every night.
- **No per-target effect key.** Execution is deduped by asset id, not by `(kind, linkedId)`. Two distinct assets serving the same herd/field each apply their effect (arguably correct); the engine has no target-level "one effect" guarantee to show the agent.
- **`set_automation` default rule id is `AUTO-${kind}`** (`:431`): a second rule of the same kind silently replaces the first unless the agent supplies an explicit `ruleId`. The schema does expose `ruleId`, and the advisory notice asks for a "distinct ruleId", but there is no upfront refusal on overwrite.

## Fix

- Exclude `notice_only` kinds from the wear charge: in `executeAutomationAsset`, gate the `useAutomationAsset` call on `AUTOMATION_ASSET_EFFECTS[asset.kind] === 'night_effect'` (or give those kinds `wearPerNight: 0`). Keep theft deterrence driven by `installedSecurityCameras`, which already checks service and power.
- In `set_automation`, refuse an overwrite of a different field/herd/asset binding with `RULE_ID_CONFLICT` naming `ruleId`, or derive the default id from `kind + (fieldId|herdId|assetId)` so two assets of one kind get distinct rules without hidden knowledge.
