# Stage 5 - Automation coverage

Prompt stage 5: trace `runNightAutomations`; do standing night automations
operate on the new domain on a live tick?

## What works

- `runNightAutomations` (`src/farmbench/engine/automation.ts:498-...`) runs at
  Night from the scheduler system (`scheduler/index.ts:2236-2240`) and first
  advances infrastructure, drainage, waste inspection, maintenance and labour
  charges (`507-511`).
- Rules are read from persisted state each Night (`512`), never cached, and a
  rule executes only when a serviced, powered asset is bound to it
  (`512-560`; asset lookup `assetForRule`). Executions are returned as
  telemetry and appended as `AUTOMATION_EXECUTED` notices
  (`scheduler/index.ts:2245-2277`).
- Rule kinds are the closed set `irrigation_timer`, `frost_heater`,
  `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`
  (`state/advanced-systems-state.ts:374-381`), and the bought assets map onto
  them (`automation-profiles.ts:65-177`): auto feeder, robotic milker, manure
  scraper, ventilation, irrigation controller, grain dryer, egg collector,
  generator, security camera.
- `set_automation` adds/cancels rules and validates exact asset bindings
  (`tools/registry/operations.ts:387`, `673`), and `buy_automation` buys the asset
  (`automation-assets.ts#buyAutomationAsset`).

## What is broken or missing

**AD-01 - no automation seam for apiary, bees or aquaculture.**

- No rule kind and no automation asset targets a hive or a pond
  (`advanced-systems-state.ts:374-381`, `automation-profiles.ts:65-177`).
  `runNightAutomations` therefore cannot act on those domains at all; their
  night behaviour is only the tick system's own pass.
- `advanceAquacultureNight` is a real night pass - it returns early unless
  `clock.phase === 'night'` (`animal-enterprises.ts:807-812`) - but it is called
  from the `aquaculture` tick system, not from `runNightAutomations`.
- The apiary system runs every phase with no night-only branch
  (`bees.ts:1066-...`; the only phase branch is `completedClock.phase === 'morning'` at `1174`), so
  apiary has neither a night automation nor a night-specific settlement.
- Manure has no dedicated rule either; the `auto_scraper` is a livestock-housing
  asset (`automation-profiles.ts:96-108`).

The rest are covered: farm fields (irrigation, frost heater), livestock
(feeder, milker, scraper, ventilation, egg collector), storage (grain dryer),
security/power (camera, generator).

## Fix

- If apiary and aquaculture are meant to be automatable, add `apiary_feeder`
  and `pond_aerator`/`auto_feeder` asset kinds with profiles and rule kinds,
  and wire their effects through `applyAutomationEffect`; otherwise document in
  `lat.md/scheduler.md:76-84` that automation is limited to
  farm/livestock/storage/security assets.
- Reconcile the two "night" notions in the docs (automation rules vs a domain's
  own night pass) so the coverage matrix is unambiguous (AD-01).
