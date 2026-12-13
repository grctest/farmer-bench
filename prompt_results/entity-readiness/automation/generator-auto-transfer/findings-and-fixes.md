# Findings and fixes - generator auto-transfer (`generator_auto_transfer`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 5 / Low 6**.

## GN-M1 (Medium) - Shared `security` rule kind plus hidden `assetId`

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-profiles.ts:159` (generator `ruleKind: 'security'`) and `:170` (camera `ruleKind: 'security'`); `src/farmbench/engine/automation-assets.ts#assetForRule` (372-396); `src/farmbench/tools/registry/operations.ts:462` (`assetId` read) and `src/farmbench/tools/registry.ts#mutationToolArgKeys` (347-368).
- Why: with both a transfer switch and a yard camera installed, an unbound `security` rule resolves to no asset and becomes advisory (`automation.ts:694-711`); the only fix, `assetId`, is not in the provider schema. Camera deterrence is asset-based and survives, but the switch's standby path never runs.
- Fix: give the two assets distinct rule kinds, or make `assetId` discoverable and have the advisory name it. 
- Positive regression: with both installed, a rule bound by `assetId` executes the named asset; the other records `no_enabled_rule`.
- Negative regression: with one security asset, the unbound rule still binds it.

## GN-M2 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: one wear point per carried outage night means up to ~3.65 repairs/yr at 160,000 plus the 160,000 annual charge.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn switch repaired once is at 100 and the year stamp blocks a second annual charge.

## GN-M3 (Medium) - Labour upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274).
- Why: the switch saves 0 h but requires 0.1 h, so the farm pays 180 c/night even when the asset is worn or has no enabled rule; the `netHoursSaved` credit is 0.
- Fix: only charge upkeep for `conditionPct > 0` assets in `boundAssetIdsForRules(state)`.
- Positive regression: worn/unbound switch -> no `AUTOMATION_LABOUR_UPKEEP` posting.
- Negative regression: a serviced, bound switch still posts 180 c/night.

## GN-M4 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both.
- Why: `assetId` is required to disambiguate GN-M1.
- Fix: name the keys in the descriptions or hand-write the schemas.
- Positive regression: `exportToolSchemas()` contains `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## GN-M5 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable - and this is the tool the whole power seam depends on.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| GN-L1 | Fuel burn derives from generator capacity, not carried load | `power-system.ts:334-340,349-356` | Document or scale by carried load | 2 kW load burns less than 19 kW / zero load still has the floor |
| GN-L2 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool | Advisory names a tool / valid binding executes |
| GN-L3 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Outage Night shows standby wear |
| GN-L4 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| GN-L5 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| GN-L6 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |

## Previously noted items checked

- G-F1 (transfer-switch condition never decays): **resolved** - `useAutomationAsset` is called from `automation.ts:217-220` and the switch wears on outage nights.
- A-F1 (`generatedKwh` schema): resolved by the explicit `get_power_status` schema (`operations.ts:883-885`).
- A-F2 (worn-out alert tool): the condition alert names `service_automation`; the notice-code map still says `buy_automation` (GN-L4).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
