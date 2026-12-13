# Stage 5 - Capital rules

Do capital automations produce real effects, not just notices?

## What works

- `buy_automation` (`src/farmbench/tools/registry/operations.ts:673-745`) purchases an automation asset; `buyAutomationAsset` gates on enterprise scale and posts capital to the ledger (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`; `lat.md/scheduler.md#Capital automation`). `service_automation` restores a worn asset.
- `applyAutomationEffect` (`src/farmbench/engine/automation-effects.ts:801-845`) applies real state effects for seven asset kinds: feed delivery, egg collection, milking-clock completion, manure scraping, ventilation, irrigation tuning and grain drying (with an energy bill). These reach existing inventory and herd seams, not a notice alone.
- Assets execute only when an enabled rule binds them (`boundAssetIdsForRules`, `automation-assets.ts:405-420`), only with power and backup headroom (`automation.ts:700-740`), and at most once per Night (`wornAssets`). Wear is one point per executed Night (`useAutomationAsset`, `automation.ts:188-215`), and annual maintenance plus still-required labour are posted by `chargeAutomationAnnualMaintenance`/`chargeAutomationLabourNight` (`automation.ts:514-515`) - these are real cash/ledger effects.
- A robotic milker satisfies the dairy parlour gate at collection, and serviced cameras feed the gated theft-night path (per `lat.md/scheduler.md#Capital automation`).

## What is broken or missing

- **`FB-08-01` (Low): the `security` rule kind can never produce a state effect.** Its only asset kinds - `generator_auto_transfer` and `security_camera` (`automation-profiles.ts:148-171`) - are both `notice_only` in `AUTOMATION_ASSET_EFFECTS` (`automation-assets.ts:734-746`), and `applyAutomationEffect` returns the unchanged state with a notice for both (`automation-effects.ts:822-845`). `lat.md/scheduler.md#Capital automation` says the effect layer applies real Night effects "for every asset kind - ... camera monitoring and generator standby", which is not true for those two.
- **`FB-08-03` (Low): the execution log reports `applied: true` for those no-ops.** `executeAutomationAsset` derives `didWork` from notes, not from state identity (`automation.ts:188-215`), so a powered camera or a generator during an outage is logged as applied and wears the asset while `effect.state === state`. `lastAutomationNight` therefore cannot distinguish "executed a notice" from "changed the farm".
- Maintenance and labour are charged even when no rule is enabled, as long as assets are installed (`chargeAutomationAnnualMaintenance`/`chargeAutomationLabourNight` run before the rule loop, `automation.ts:514-515`) - a real cost that the status view should make explicit.

## How to fix

- Either give the `security` kind a real effect (e.g. persist a theft-deterrence factor read by the theft pass) or remove it from `AUTOMATION_RULE_KINDS` and document the camera/generator as purchase-only infrastructure.
- Derive `applied` from `effect.state !== state`; record notes separately (`noticesOnly: true`).
- Correct `lat.md/scheduler.md#Capital automation` to say 7 of 9 asset kinds apply state effects and 2 are notice-only.

## Evidence

- `src/farmbench/tools/registry/operations.ts:673-800`; `src/farmbench/engine/automation-effects.ts:801-845`; `src/farmbench/engine/automation-assets.ts:405-420,734-780`; `src/farmbench/engine/automation-profiles.ts:65-171`; `src/farmbench/engine/automation.ts:188-215,498-820`.
- `lat.md/scheduler.md#Capital automation`.
- Runtime: not re-probed.
