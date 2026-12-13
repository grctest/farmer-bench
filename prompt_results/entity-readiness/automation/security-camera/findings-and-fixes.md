# Findings and fixes - security camera (`security_camera`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 6 / Low 6**.

## SC-M1 (Medium) - Shared `security` rule kind plus hidden `assetId`

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-profiles.ts:170` (camera `ruleKind: 'security'`) and `:159` (transfer switch); `src/farmbench/engine/automation-assets.ts#assetForRule` (372-396); `src/farmbench/tools/registry/operations.ts:462`; `src/farmbench/tools/registry.ts#mutationToolArgKeys` (347-368).
- Why: with both assets installed an unbound `security` rule resolves to none and becomes advisory (`automation.ts:694-711`); the fix, `assetId`, is not in the provider schema.
- Fix: distinct rule kinds for the camera and switch, or make `assetId` discoverable and named by the advisory.
- Positive regression: with both installed, an `assetId`-bound rule executes the named asset and the other records `no_enabled_rule`.
- Negative regression: with one security asset, the unbound rule still binds it.

## SC-M2 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: ~100 wear nights per repair cycle -> up to ~3.65 repairs/yr at 30,000 plus the 30,000 annual charge.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn camera repaired once is at 100 and the year stamp blocks a second annual charge.

## SC-M3 (Medium) - Labour saving credited for worn or rule-unbound cameras

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: the camera advertises 0.1 h/day saved and 0 h required, so the reserve is reduced by 0.1 h/day even when the camera is worn or has no enabled rule. There is no upkeep posting (still-required is 0), so the defect is a credit-only one.
- Fix: filter the credit to `conditionPct > 0` assets in `boundAssetIdsForRules(state)`.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, reserve unchanged.
- Negative regression: serviced, bound camera -> 0.1 h and reserve reduced.

## SC-M4 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both.
- Why: exact binding is required to disambiguate SC-M1 and is invisible.
- Fix: name the keys in the descriptions or hand-write the schemas.
- Positive regression: `exportToolSchemas()` contains `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## SC-M5 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## SC-M6 (Medium) - Camera condition only decays when a rule executes it

- Evidence class: source-verified.
- Where: `automation-assets.ts#installedSecurityCameras` (333-340); `automation.ts:188-222` (wear only on rule execution); `farm-security.ts#theftDeterrenceFactor` (469-509).
- Why: deterrence checks `conditionPct > 0` and power but not rule binding, and only a bound rule decrements condition. An unbound camera therefore deters at full share permanently; C-F1 is resolved only for rule-bound cameras.
- Fix: make the deterrence contribution require a serviced, bound camera, or wear the camera from the deterrence read; keep the power gate.
- Positive regression: an unbound camera contributes nothing (or wears when it deters); a bound, powered camera yields 0.25.
- Negative regression: a condition-0 camera contributes nothing and a serviced one restores 0.25.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| SC-L1 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool | Advisory names a tool / valid binding executes |
| SC-L2 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Powered Night shows the camera notice and wear |
| SC-L3 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| SC-L4 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| SC-L5 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |
| SC-L6 | One camera saturates the 0.25 loss share; extra cameras add nothing | `farm-security.ts:473`; `automation-assets.ts:333-340` | Document or scale with count | Second camera improves (or is documented) / one camera unchanged |

## Previously noted items checked

- C-F1 (camera condition never decays): **partially resolved** - wear is live only for rule-bound, powered cameras (SC-M6).
- A-F1 (`generatedKwh`): resolved by the explicit `get_power_status` schema (`operations.ts:883-885`).
- A-F2 (worn-out alert tool): the condition alert names `service_automation`; the notice-code map still says `buy_automation` (SC-L3).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
