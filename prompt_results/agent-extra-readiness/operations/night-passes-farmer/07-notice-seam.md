# Stage 7 — Notice seam

**Question:** do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?

## Counted result (source-verified)

Of the six kinds in `AUTOMATION_RULE_KINDS`:

- **1 proposes a work order:** `irrigation_timer`. Below the soil-moisture threshold and with no
  pending order, `runNightAutomations` creates `operation: 'irrigate_run'` with
  `effectData: { kind: 'irrigate_field', mm: rule.amount ?? 6 }`
  (`automation.ts`, lines 679–700). Because `autoActivateIrrigationEnabled` defaults to false
  (`src/farmbench/engine/run-config.ts#autoActivateIrrigationEnabled`, lines 330–334), a default
  run leaves it `proposed` and records `needs_activation` with
  `enablingTool: 'activate_work_order'` (lines 711–737). The completion path is real:
  `irrigate_field` is settled by `src/farmbench/engine/crop-completion.ts`, line 1769.
- **5 require a purchased asset to do anything:** `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`. Without an asset, the branch records
  `reason: 'no_execution_seam'` and appends an `AUTOMATION_RULE_ADVISORY` notice
  (`automation.ts`, lines 749–766). This is the suspected advisory seam and it is real on a fresh
  farm, which has no `automation` rules and no `automationAssets` seam.
- Even with assets, two of the nine asset kinds are `notice_only` (camera, generator) —
  `AUTOMATION_ASSET_EFFECTS` in `automation-assets.ts`, lines 708–720.

So **5 of 6 rule kinds are advisory-only until capital is bought**, and the only work-order
proposal is the irrigation timer. This is an intentional design in
`lat.md/scheduler.md#Capital automation` ("Standing Night rules are free intents; a purchased asset
is the priced equipment that executes them"), but under the audit's criterion an advisory-only
published kind is a finding, not a pass. Finding **F5**.

## What works

- The `no_execution_seam` outcome is observable, not silent: it is returned in `executions`, turned
  into an `AUTOMATION_EXECUTED` notice by the live caller (`scheduler/index.ts`, lines 2316–2340),
  persisted in `lastAutomationNight` and projected into `Observation.infrastructure.automation.lastNight`
  (`observe-views.ts#projectAutomationView`, lines 2711–2713, 2762–2774).
- Notice ids are unique through `uniqueNoticeId` (`automation.ts#appendAutomationNotice`, lines
  166–193), so two same-kind rules do not collide.
- An asset with no enabled rule is reported as `no_enabled_rule` rather than silently running
  (`automation.ts`, lines 809–818), enforcing "rule layer is authoritative".

## What is broken or missing for an agent

- **`no_execution_seam` conflates two causes.** Both "no matching serviced asset" and
  "multiple serviced assets, no unique binding" produce the same execution `reason`; only the
  prose notice text differs (`automation.ts`, lines 749–766; resolution in
  `automation-assets.ts#assetForRule`, lines 345–368). An agent cannot branch on the machine-readable
  field to know whether to `buy_automation` or to add an `assetId`. Finding **F4**.
- Because `set_automation` cannot advertise `assetId` (finding **F1**), the "add an assetId"
  recovery is itself unreachable for a schema-driven provider. The two findings compound: an
  ambiguous `overnight_work_continuation` (three candidate assets) is permanently advisory.
- The notice code is `AUTOMATION_RULE_ADVISORY`; the string `no_execution_seam` appears only in the
  execution record/message. An agent filtering notices by code will not find it.

## Fix

Split the reason into `no_matching_asset` and `ambiguous_asset_binding`, add machine-readable
`matchingAssetIds?: string[]` to `AutomationExecution`, and mirror it into the notice `data`
(surfaced through `get_automation_status` / observation). Combined with F1's schema fix, the agent
can then choose between buying and binding.

## Evidence

`lat.md/scheduler.md#Standing night automations` and `#Capital automation`;
`src/farmbench/engine/automation.ts#runNightAutomations`;
`src/farmbench/engine/automation-assets.ts#assetForRule`, `#AUTOMATION_ASSET_EFFECTS`;
`src/farmbench/engine/run-config.ts#autoActivateIrrigationEnabled`.
Runtime was not re-probed (static evidence only).
