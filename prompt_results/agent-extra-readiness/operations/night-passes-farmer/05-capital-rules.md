# Stage 5 — Capital rules

**Question:** do capital automations produce real effects, not just notices?

## What works (source-verified)

- `buyAutomationAsset` gates on scale, duplicate, record cap and cash, posts a balanced
  `equipment`/`cash` ledger entry, and installs generator capacity through `installGenerator`
  (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, lines 147–240). Live caller:
  `src/farmbench/tools/registry/operations.ts#buy_automation`, lines 706–764.
- `applyAutomationEffect` (`src/farmbench/engine/automation-effects.ts#applyAutomationEffect`,
  lines 1002–1049) dispatches nine asset kinds. Seven are `night_effect` and use existing seams:
  feed inventory → herd reserve (line 1010), eggs (1012), milking clock (1014), manure pool →
  storage (1016), frost-triggered confinement health (1018), pivot uniformity (1020), wet-grain
  drying with metered fuel (1022). Live caller chain: `runNightAutomations` → `executeAutomationAsset`
  (automation.ts:226–262) → `applyAutomationEffect`.
- Capital is authoritative: `boundAssetIdsForRules` (`automation-assets.ts`, lines 378–394) means
  an installed asset stays idle without an enabled rule; `powerAvailable` and
  `automationLoadWithinBackup` gate execution (`automation.ts` lines 768–782). Wear is charged once
  per asset per Night via `useAutomationAsset` (automation-assets.ts:247–270); a worn asset stops
  executing until `serviceAutomationAsset` (lines 499–545). Live callers for both exist in
  `operations.ts#service_automation` and the night runner.
- Residual labour is a real debit: `chargeAutomationLabourNight` posts `custom_work`/`cash`
  (`automation.ts`, lines 271–314), sourced from `automationLabourHoursForState`
  (`automation-assets.ts`, lines 401–429).
- The robotic milker stamps `missedMilkings`/`lastMilkDay` and still requires the gated `collect`
  path to create a milk lot (`automation-effects.ts#autoMilking`, lines 369–407); a serviced camera
  lowers realized theft loss through `theftDeterrenceFactor`
  (`src/farmbench/engine/farm-security.ts`, line 485; called from
  `src/farmbench/engine/finance/transfers-night.ts`, line 211).

## What is broken or missing for an agent

- **Notice-only assets.** `security_camera` and `generator_auto_transfer` are declared
  `notice_only` in `AUTOMATION_ASSET_EFFECTS` (`automation-assets.ts`, lines 708–720) and return
  the input state unchanged (`automation-effects.ts`, lines 1024–1045). The `security` rule kind
  therefore cannot change state on its own; its only benefit is indirect via the theft pass. This
  is disclosed in `get_automation_status` (operations.ts:919–924) but remains a published rule kind
  with no direct effect. Finding **F5**.
- **A subtle wear inconsistency:** `executeAutomationAsset` overrides `didWork` to true for a
  powered camera (`automation.ts`, lines 247–256), so a `notice_only` asset loses one condition
  point per Night even though its effect mutates nothing. This is consistent with "serviced camera
  required for deterrence" but conflicts with the literal `notice_only` label; document it.
- **Provider cannot express `linkedId` when buying** (`operations.ts#buy_automation`, line 718,
  vs its description, lines 710–712; filtered by `registry.ts#mutationToolArgKeys`). For
  `auto_feeder`, `buyAutomationAsset` hard-fails without a linked herd
  (`automation-assets.ts`, lines 155–157), so a schema-driven agent can never buy that asset. There
  is no reassignment seam (`AUTOMATION_EXCHANGE_CAPABILITIES`, automation-assets.ts:758–763).
  Finding **F2**.

## Fix

1. Add `linkedId` to `buy_automation`'s description/schema (F2).
2. Either implement a real camera/generator Night effect or relabel the `security` rule kind as
   "advisory/detection only" in `AUTOMATION_RULE_KINDS` documentation and the status tool; keep the
   theft-pass note explicit.
3. State in `lat.md/scheduler.md#Capital automation` that a powered notice-only camera still wears
   nightly because deterrence requires a serviced unit.

## Evidence

`lat.md/scheduler.md#Capital automation`; `lat.md/machinery-labor.md`;
`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`;
`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#boundAssetIdsForRules`;
`src/farmbench/engine/automation-effects.ts#applyAutomationEffect`.
Runtime was not re-probed (static evidence only).
