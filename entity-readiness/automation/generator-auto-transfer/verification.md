# Verification record — generator_auto_transfer

## Constraints honored

- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search returned no results (no configured key), so direct reads and `grep` were used.
- Work was source-first against current `src/farmbench`; no prior `agent-readiness*/`, `code-quality*/`, environmental or sales audit was used to establish status.
- Not run: `bun test`, full `check` chain, dispatcher probe, any live model provider. Runtime behavior is **not re-probed**; no runtime success is claimed.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, `plan-prompt/`.

## Symbol existence checks (grep, source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| AUTOMATION_ASSET_KINDS / AUTOMATION_ASSET_PROFILES / MAX_AUTOMATION_ASSETS | present | engine/automation-assets.ts:14/53/175 |
| generator_auto_transfer profile row | present | engine/automation-assets.ts:133 |
| scaleFor / buyAutomationAsset / useAutomationAsset / serviceAutomationAsset | present | engine/automation-assets.ts:192/207/281/357 |
| automationLoadKw / automationLoadWithinBackup / assetForRule | present | engine/automation-assets.ts:313/324/341 |
| automationServiceObservation / automationAssetConditionAlerts | present, test-only callers | engine/automation-assets.ts:426/479; tests/unit/w3-power.test.ts |
| AUTOMATION_SERVICE_DUE_CONDITION_PCT | present (=10) | engine/automation-assets.ts:401 |
| AUTOMATION_RULE_KINDS | present; excludes set_milking | engine/state/advanced-systems-state.ts:362 |
| runNightAutomations / no_execution_seam / AUTOMATION_RULE_ADVISORY | present | engine/automation.ts:318/471/476 |
| applyAutomationEffect and this asset's branch | present | engine/automation-effects.ts:506 switch case |
| Effect constants | present where defined; not all apply to this entity | engine/automation-effects.ts:36/39/313/322 |
| powerAvailable / generatorUsable / installGenerator / advancePowerNight | present | engine/power-system.ts:125/83/290/200 |
| lowGeneratorReserveAlert | present, test-only callers | engine/power-system.ts:523; tests/unit/w3-power.test.ts |
| installedSecurityCameras / theftDeterrenceFactor / CAMERA_LOSS_SHARE | present and live | engine/automation-assets.ts:331; engine/farm-security.ts:59/382 |
| TOOL_REGISTRY / providerVisibleTools / exportToolSchemas / availableToolsForState | present | tools/registry.ts:401/541/607/519 |
| validateToolArgs / normalizeToolArgKeys / invokeTool | present | runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| buy_automation / service_automation / get_automation_status / set_automation / report_grid_outage / get_power_status | present once each, no placeholder | tools/registry/operations.ts:756/787/813/304/845/872 |
| runTick / buildObservation / postLedgerEntry / assertStateInvariants | present | engine/tick.ts:80; engine/observe.ts:2170; engine/ledger.ts:141; engine/state/invariants.ts:98 |
| NOTICE_TOOL_BY_CODE / noticeEnablingTool | present; effect codes absent | engine/observe-alerts.ts:1998/2083 |
| hoursSavedPerDay / labourHoursStillRequiredPerDay consumers | absent outside profile + notice string | engine/automation-assets.ts:36/38; engine/automation.ts:515 — F1 |
| annual time-based maintenance charge | absent | engine/automation-assets.ts#serviceAutomationAsset is the only consumer — F6 |
| set_milking in AUTOMATION_RULE_KINDS | ABSENT (profile-only ruleKind) | engine/automation-assets.ts:76 vs advanced-systems-state.ts:362 — F2 |

## Design/committed artifacts consulted (dated evidence only)

- `lat.md/scheduler.md` — Standing night automations and Capital automation; rules are free intents and notice-only seams are gaps (committed-artifact/historical).
- `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/plan-prompts.md`, `lat.md/state-seams.md`, `lat.md/weather.md`, `lat.md/land-water.md` — implementation map and automation seams (committed-artifact).
- `lat.md/remediation-state.md`, `lat.md/agent-readiness.md`, `CHANGELOG.md` — history of NAV buckets and unique night notice ids (historical).
- `README.md` — whole-farm reference baseline; not entity proof (committed-artifact).

## Claims classified

- `source-verified`: profile values, registration/schema/availability, handlers, engine mutations, Night loops, ledger/NAV, invariants and all absences named above.
- `committed-artifact`: exported fallback schemas, `lat.md` docs, README/CHANGELOG, reference artifacts.
- `runtime-probed`: none.
- `historical`: prior remediation notes used only for context.

## Arithmetic sanity (source-derived, not runtime)

- Capital 2,800,000¢ + profile maintenance 160,000¢ only when `service_automation` is called (F6); no caller-supplied price reaches `buyAutomationAsset`.
- Rated draw 0 kW appears in both `AUTOMATION_ASSET_PROFILES.powerKw` and `AUTOMATION_POWER_KW` (F5); with no power seam `powerAvailable` returns true.
- Condition decays at most one point per executed night; service restores to 100; `assetForRule` stops returning an asset at condition <= 0.
- No 365-day fixed-seed run was performed, so terminal-state and profitability claims are explicitly **not** made.
