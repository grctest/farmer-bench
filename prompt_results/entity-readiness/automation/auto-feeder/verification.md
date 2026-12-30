# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe was run.

## Evidence classes

| Class | Used | Note |
|---|---|---|
| `source-verified` | Yes — all section-3 stage claims | Read current files and traced callers |
| `committed-artifact` | No | No dated artifact used as current proof |
| `runtime-probed` | No | Explicitly not performed |
| `historical` | Only for stale-finding re-checks | AF-03/AF-04 not reproducible |

## Source symbol anchors

Occurrences counted across `src/farmbench/**/*.ts` with a word-boundary grep.

| Anchor | File present | Symbol present | Exported | Occurrences |
|---|---|---:|---:|---:|
| `automation-assets.ts#AUTOMATION_ASSET_KINDS` | yes | yes | yes | 7 |
| `automation-assets.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes | 35 |
| `automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | 6 |
| `automation-assets.ts#scaleFor` | yes | yes | yes | 2 |
| `automation-assets.ts#buyAutomationAsset` | yes | yes | yes | 3 |
| `automation-assets.ts#useAutomationAsset` | yes | yes | yes | 3 |
| `automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | 3 |
| `automation-assets.ts#sellAutomationAsset` | yes | yes | yes | 3 |
| `automation-assets.ts#automationLoadKw` | yes | yes | yes | 10 |
| `automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | 12 |
| `automation-assets.ts#assetForRule` | yes | yes | yes | 11 |
| `automation-assets.ts#automationLabourHoursForState` | yes | yes | yes | 10 |
| `automation-assets.ts#chargeAutomationAnnualMaintenance` | yes | yes | yes | 3 |
| `automation-assets.ts#automationServiceObservation` | yes | yes | yes | 6 |
| `automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | 5 |
| `automation.ts#runNightAutomations` | yes | yes | yes | 4 |
| `automation-effects.ts#applyAutomationEffect` | yes | yes | yes | 5 |
| `power-system.ts#powerAvailable` | yes | yes | yes | 42 |
| `power-system.ts#generatorUsable` | yes | yes | yes | 5 |
| `power-system.ts#advancePowerNight` | yes | yes | yes | 3 |
| `power-system.ts#installGenerator` | yes | yes | yes | 5 |
| `power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | 5 |
| `operations.ts#buyAutomationAsset` (handler) | yes | yes | n/a (tool entry) | 1 registered |
| `observer` path: `observe.ts#buildObservation` | yes | yes | yes | 16 |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |

`operations.ts#buyAutomationAsset` is an imported engine function; the earlier
"not exported" stub finding was incorrect. All cited files exist.

## Tool registrations

Each tool name is registered exactly once in `src/farmbench/tools/` (no shadow
or placeholder duplicate):

| Tool | Registry entry | Domain | Phase | Schema |
|---|---|---|---|---|
| `buy_automation` | `operations.ts` order 76 | operations | M/A/E | generated closed (assetKind/kind/linkedId) |
| `sell_automation` | `operations.ts` order 76.5 | operations | M/A/E | `schemaWithExtraArgs` (assetId) |
| `service_automation` | `operations.ts` order 77 | operations | M/A/E | generated closed (assetId) |
| `get_automation_status` | `operations.ts` order 78 | operations | `*` | generated closed |
| `set_automation` | `operations.ts` order 59.5 | operations | M/A/E | generated closed + `assetId` |
| `report_grid_outage` | `operations.ts` order 79 | operations | `*` | `schemaWithExtraArgs` |
| `get_power_status` | `operations.ts` order 80 | operations | `*` | `schemaWithExtraArgs` |

Dispatch chain checked: `TOOL_REGISTRY` → `providerVisibleTools` /
`exportToolSchemas` → `availableToolsForState` → `invokeTool` /
`invokeToolCore` (`normalizeToolArgKeys` then `validateToolArgs` then handler).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md` (Standing night automations, Capital automation) | yes |
| `lat.md/land-water.md` (Infrastructure inventory and power) | yes |
| `lat.md/weather.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

Additionally read: all 59 non-test `lat.md/*.md` files were present in the tree;
`README.md` and `CHANGELOG.md` were consulted. No `plans/` or `deferred/`
material was used for current status.

## Runtime checks not performed

- No `bun test`, no full check chain, no live model provider, no
  `FARMBENCH_VALIDATE_*` run.
- No fixed-seed dispatcher probe was authorized; therefore no claim in this
  report is `runtime-probed`.
- The `auto_feeder` 365-day reconciliation is source-derived arithmetic on the
  published constants, not an observed run.

## Caller checks (confirm/refute)

| Symbol | Prior suspicion | Result |
|---|---|---|
| `automation-assets.ts#automationServiceObservation` | test-only callers | **Refuted** — `operations.ts` (`get_automation_status`) and `observe-views.ts` (`projectAutomationView`) |
| `automation-assets.ts#automationAssetConditionAlerts` | test-only callers | **Refuted** — `operations.ts` and `observe-views.ts` alert fan-in |
| `power-system.ts#lowGeneratorReserveAlert` | test-only callers | **Refuted** — `operations.ts` (`get_power_status`) and `observe-views.ts` alert fan-in |

## Summary

- Anchors checked: 25; missing: 0.
- Cited tool registrations: 7; duplicate registrations: 0.
- `lat.md` references unresolved: 0.
- Findings: 2 High (AF-M1, AF-M2), 5 Low (AF-L1..AF-L5), 0 Critical.
- Overall verdict: **Partially functional** (technical functional in source;
  economic non-viable in one season; runtime not re-probed).
