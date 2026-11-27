# Stage 5 — Capital rules

## Question

Do capital/rule combinations produce real state mutations and settlement, or only notices?

## Intended contract (docs)

`lat.md/scheduler.md#Capital automation` (lines 57–61): standing rules are free intents; a purchased asset is the priced equipment. `runNightAutomations` executes a non-irrigation rule only when a serviced asset exists and power reaches it, otherwise recording `no_execution_seam` or `power_unavailable`; serviced, powered assets also act every Night without a rule. `applyAutomationEffect` applies real Night effects for every asset kind through existing inventory and herd seams. Each executed night wears the asset by one point, and `serviceAutomationAsset` restores it. `lat.md/state-seams.md#Manure and advanced systems` (line 37) places `automationAssets` on extended state.

## What works

- Purchase/service are live and priced: `buyAutomationAsset` (`src/farmbench/engine/automation-assets.ts:207-274`) checks scale, record cap, and cash, posts a balanced equipment/cash ledger entry, installs `generator_auto_transfer` via `installGenerator`; `serviceAutomationAsset:333-374` restores condition for the annual fee. `--seed 1` P2 probe bought `auto_feeder` (2,500,000c) and `security_camera` (400,000c) through `buy_automation`, both OK.
- Real effects are applied through existing seams by `applyAutomationEffect` (`src/farmbench/engine/automation-effects.ts#applyAutomationEffect:445-490`): feed drawn from inventory into `feedReserveKg` (`autoFeed:55`), eggs minted from `productUnits` with a ledger posting (`autoEggCollection:126`), milking clock stamped without minting milk (`autoMilking:204`), manure reduced (`autoScraping:239`), health nudged (`autoVentilation:269`), pivot uniformity tuned (`autoIrrigationTuning:314`), wet grain dried with a utilities/cash posting (`autoGrainDrying:365`). `--seed 1` P2 probe measured herd feed `0 → 96.845 kg` and both assets worn to 99%.
- Security capital has an off-notice effect: `installedSecurityCameras` (`automation-assets.ts:307-314`) is consumed by `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:346`, which multiplies Night theft loss. The `security` *rule* itself only emits `AUTOMATION_SECURITY_MONITORED`, but the asset reduces realized loss independently of the rule.
- Continuous automation works with zero rules (`--seed 1` P4 probe: 0 rules, feed still delivered, asset worn to 99%), matching the docs.
- Power is a real gate: `powerAvailable(next)` is checked at `automation.ts:124` and `:212`, with a priced `IRRIGATION_POWER_UNAVAILABLE` notice; the `report_grid_outage` / `get_power_status` tools expose it (`operations.ts:686-729`).

## What is broken or missing for an AI agent

- **Two same-kind assets crash the Night tick** because `applyAssetEffect`'s notice id lacks the asset id (`automation.ts:43`). `--seed 1` P2 probe: two `security_camera` purchases succeeded, the night tick threw `TypeError: state contains duplicate notice IDs`. This makes buying a second camera/feeder an unrecoverable run failure.
- **`robotic_milker` cannot be driven by a standing rule** because its published `ruleKind` is outside `AUTOMATION_RULE_KINDS` (`--seed 1` P1 probe: `VALIDATION_ERROR`). It still works as continuous automation, but the tool surface contradicts the profile the same tool returns.
- **Published labour bands are cosmetic.** `labourHoursStillRequiredPerDay` / `hoursSavedPerDay` (`automation-assets.ts:30-49`) are read nowhere except the string built at `automation.ts:248`; a full grep finds no consumer in the labor Night pass. The `hands_required` text in the notice is the only trace, so a capital purchase does not book, reserve, or even report a concrete crew-hour number to any state field.
- **`frost_heater` capital is a ventilation effect, not frost heat** (`ventilation_controller.ruleKind = 'frost_heater'`; `autoVentilation` only adds 0.5 health). An agent buying a "ventilation controller" to satisfy a frost rule gets health support, not a frost gate.

## Fix

1. Make effect-notice ids asset-unique: thread `asset.id` into `applyAssetEffect` (or use `uniqueNoticeId` against `next.notices`) so multiple same-kind assets can coexist.
2. Align `robotic_milker.ruleKind` with `AUTOMATION_RULE_KINDS` (or add `set_milking` to the enum and executor).
3. Consume `labourHoursStillRequiredPerDay` in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (reserve/charge crew hours) or mark the field explicitly advisory in `AUTOMATION_ASSET_PROFILES` and the docs.
4. Map the frost rule to a genuine frost effect or rename the kind; update `set_automation`'s description accordingly.

## Evidence citations

`--seed 1` P2 fields `capital.buyResults`, `capital.feedBefore/After`, `capital.assetsAfterNight`, `capital.automationNotices`, `duplicateAssets.phaseSteps`; P1 `setMilkingRuleResult`; P4 `ruleCount:0`, `feedAfter`, `assetCondition`; `src/farmbench/engine/automation-assets.ts#buyAutomationAsset:207`, `#useAutomationAsset:281`, `#installedSecurityCameras:307`, `#serviceAutomationAsset:333`; `src/farmbench/engine/automation-effects.ts#applyAutomationEffect:445`; `src/farmbench/engine/farm-security.ts:346`.
