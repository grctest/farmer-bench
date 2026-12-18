# Verification - irrigation controller (`irrigation_controller`)

## What was verified

Every material claim in this pack is labelled with one evidence class:

| Class | Meaning | Used for |
|---|---|---|
| **source-verified** | Read from current `src/` in this tree | registry entries and phases, handlers, engine mutations, gates, constants, callers |
| **committed-artifact** | Read from a checked-in artifact or catalog | the provider tool schemas in `docs/reference/tools/*.json`; profile/catalog numbers cross-checked against `lat.md` |
| **runtime-probed** | From an executed run | **nothing in this pack** |
| **historical** | An earlier audit or changelog statement | the prompt's post-remediation notes (I-F1 resolved, A-F1..A-F3 resolved) and the I-F2 recheck instruction |

This is a source-only audit: no `bun test`, no full check chain and no live model provider was run. No fixed-seed 365-day run was executed, so runtime success is not claimed anywhere.

## Fixed reasoning basis

| Item | Value |
|---|---|
| Seed | `entity-irrigation-1` (chosen for this audit; no run executed) |
| Ruleset | `realism_v1` (the only ruleset resolved by `resolveRunConfig`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Entity | one `irrigation_controller`, rule kind `irrigation_timer` |

## Corpus read

All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Prior reports were consulted only after the source-first findings were formed: the previous pack in this folder was thin and recorded no finding IDs, so I-F1/I-F2/A-F1..A-F3 were taken from the prompt's historical notes and rechecked against current source (I-F2: the Night switch does pass `rule.assetId`; the provider schema still cannot express it, IC-M1).

## Source inspected (pack-specific)

- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/water-rights.ts` (`pivotUniformityFactor`, `hasIrrigationSystem`, `applyIrrigateCompletion`)
- `src/farmbench/engine/water-operations.ts` (`servicePivot`)
- `src/farmbench/engine/crop-zone-commit.ts` (`ZONE_DE_OPS`, `applyZoneDECommit` `irrigate_run`)
- `src/farmbench/engine/scheduler/index.ts` (`runNightAutomations` call site, D/E zone fan-out)
- `src/farmbench/engine/scheduler/capacity.ts` (`overheadReserveHoursForState`)
- `src/farmbench/engine/scheduler/work-orders.ts` (`createWorkOrder`, `activateWorkOrder`, `cancelWorkOrder`)
- `src/farmbench/engine/state/advanced-systems-state.ts` (`AUTOMATION_RULE_KINDS`, `AutomationRuleState`)
- `src/farmbench/engine/state/invariants-advanced-systems.ts` (`assertAutomation`)
- `src/farmbench/engine/state/invariants-extra.ts` (`assertLeverageState`)
- `src/farmbench/engine/state/invariants.ts` (hub call, operation/effect coupling)
- `src/farmbench/engine/scoring.ts` (`automationCapitalCents`, `collectRawSums`, `assembleNav`, haircuts, bucket bases/producers)
- `src/farmbench/engine/tax.ts` (`postTaxDepreciationNight`)
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts` (automation view, alert fan-in, `NOTICE_TOOL_BY_CODE`)
- `src/farmbench/engine/tick.ts`, `src/farmbench/engine/scenario.ts`
- `src/farmbench/tools/registry.ts` (`isReadTool`, `readToolArgKeys`, `mutationToolArgKeys`)
- `src/farmbench/tools/registry/operations.ts`, `field-work.ts`, `machinery-configure.ts`, `water-operations.ts`
- `src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/tools/tool-codes.ts`

## Committed artifacts

- `docs/reference/tools/operations.json` - `set_automation` provider schema (no `assetId`).
- `docs/reference/tools/operations-5.json` - `buy_automation` (no `linkedId`).
- `docs/reference/tools/operations-7.json` - `report_grid_outage` (no `days`/`cause`/`extend`), `service_automation`, `get_automation_status`.
- `docs/reference/tools/field-work-4.json` - `inspect_pivot` (no `fieldId`/`uniformityPct`/`service`).
- `docs/reference/tools/machinery-2.json` - `refuel_generator`.
- `src/farmbench/catalog/data/parcels.json` - only `irrigated_120` carries `irrigation_pivot`.
- `src/farmbench/catalog/data/equipment.json` - `irrigation_pivot` machine row (12,000,000c, `irrigate_run`/`winterise_irrigation`).

## Probes

None. No dispatcher probe was authorised, so every dynamic path is marked **not re-probed**. Conclusions about runtime behaviour are inferences from source (for example that `applyZoneDECommit` is reached for an unzoned order on a zoned field), not observations.

## Limits

- Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds.
- Economic conclusions are arithmetic on published engine constants (Stage 12), not a profitable seed.
- No golden or reference artifact was run or regenerated.
- The exact tool-schema findings use the checked-in schema artifacts; if the artifacts are stale relative to `providerVisibleTools()`, the source reasoning in `registry.ts` still yields the same result (the description-driven narrowing).

## Evidence class per finding

| Finding | Class |
|---|---|
| IC-H1 | source-verified |
| IC-H2 | committed-artifact + source-verified |
| IC-M1 | committed-artifact + source-verified |
| IC-M2 | committed-artifact + source-verified |
| IC-M3 | source-verified + committed-artifact (parcels) |
| IC-M4 | committed-artifact + source-verified |
| IC-M5 | source-verified |
| IC-M6 | source-verified |
| IC-L1 | source-verified |
| IC-L2 | source-verified |
| IC-L3 | source-verified |
| IC-L4 | source-verified |
| IC-L5 | source-verified |
