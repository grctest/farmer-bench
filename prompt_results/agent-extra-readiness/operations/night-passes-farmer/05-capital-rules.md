# 05 — Capital rules

## Question

Do capital automations produce real effects, not just notices?

## Contract and source trace

`lat.md/scheduler.md#Capital automation` says:

- `AUTOMATION_ASSET_PROFILES` publishes capital, maintenance, power and
  residual-labour bands; every profile records
  `labourHoursStillRequiredPerDay`.
- `buyAutomationAsset` gates purchases on enterprise scale and posts capital
  to the ledger.
- `runNightAutomations` executes a non-irrigation rule only when a serviced,
  powered asset is bound to an enabled rule; otherwise it records
  `no_execution_seam` / `power_unavailable` / no_enabled_rule`.
- `applyAutomationEffect` applies real Night effects for every asset kind;
  `useAutomationAsset` wears an asset one point per executed Night, and
  `serviceAutomationAsset` restores it.
- The security camera is labelled `notice_only`: its Night effect changes no
  state; the theft-night path reads `installedSecurityCameras` separately.

Source path:

- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`,
  `#automationRepairCostCents`
- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`,
  `#serviceAutomationAsset`, `#sellAutomationAsset`,
  `#automationLabourHoursForState`, `#AUTOMATION_ASSET_EFFECTS`
- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`
- `src/farmbench/engine/automation.ts#chargeAutomationAnnualMaintenance`,
  `#chargeAutomationLabourNight`, `#executeAutomationAsset`
- Tools: `src/farmbench/tools/registry/operations.ts#set_automation`,
  `buy_automation`, `service_automation`, `get_automation_status`

## Probe evidence (`probe-night-passes-capital.seed1`)

On the seed-1 default farm (10,000,000¢ cash, 60 layer hens, 40 field acres):

- `buy_automation` succeeded for `auto_feeder` (2,500,000¢),
  `ventilation_controller` (1,800,000¢) and `security_camera` (400,000¢).
- `buy_automation` for `robotic_milker` returned `SCALE_NOT_MET` with
  `currentScale: 0` (the profile targets `dairy_cow`; the 60 layers do not
  count).
- After one Night (seed-1 day 1 is a frost night):
  - layer ration 2,000 → 1,880 kg (feed delivered) and herd feed reserve
    increased;
  - herd health 80 → 62.5 across the full tick (the ventilation rule's +0.5
    effect was applied before the later livestock tick);
  - ledger postings at Night: `Automation annual maintenance`
    (330,000¢ = 180,000 + 120,000 + 30,000), `Automation labour upkeep`
    (1,350¢ = 0.75 h × 1,800¢/h), plus livestock feed;
  - all three asset conditions 100% → 99%;
  - executions, in order:
    `R-feed applied=true`, `R-frost applied=true`, `R-security applied=true`.

## What works

- Capital automation is real, not notice-only: feed consumption, herd
  reserves, health effects, maintenance/labour ledger posting and asset wear
  all settle.
- Scale gates and exact asset binding (`assetId`) work; `set_automation`
  refuses an `assetId` whose profile `ruleKind` does not match the rule kind.
- `get_automation_status` publishes the catalog, load, backup, labour and
  service state from the same helpers the Night uses.

## What is broken or missing

- **`security` reports `applied: true` with no state mutation** (F4). The
  seed-1 capital probe shows `R-security` executed, and the camera wore 100 →
  99%, while `applyAutomationEffect` returns the unchanged state for a
  `notice_only` asset. The agent reading `applied: true` is misled about
  whether anything happened.
- **Auto-feeder purchase requires `linkedId`**, while `buy_automation`'s
  description and UI catalog do not call that out; the seed-1 capital probe
  had to supply `linkedId: H-001`.
- **Irrigation controller is unreachable from a fresh farm** because
  `scaleForAsset` filters for fields with `pivotUniformityPct`. The default
  field has none; an agent must first call `inspect_pivot` with a metered
  `uniformityPct` (which itself accepts a caller-supplied reading) before it
  can pass the 40-acre scale gate.
- **Auto-feeder/ventilation etc. need load-bearing power**, and a fresh farm
  has no `power` seam; buying a generator asset installs auto-transfer, while a
  bare `generator` infrastructure asset does not (documented, but easy to
  trip).

## Fixes

- Make `didWork` for `notice_only` kinds false when state does not change
  (F4).
- Include `linkedId` requirements and `needsPivot` in the `buy_automation`
  tool error payload and description.
- Add a `get_automation_status` field for "purchasable now" using the same
  `scaleForAsset` calculation so the agent sees the gap before trying.

## Status

- Evidence class: `source-verified`, `runtime-probed`, `docs-verified`
- Outcome: **works** for the real-effect assets; **partial** for the
  notice-only / unreachable paths.
