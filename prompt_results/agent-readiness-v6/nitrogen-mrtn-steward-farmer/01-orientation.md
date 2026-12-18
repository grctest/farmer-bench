# Stage 1 - Orientation

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Fully functional (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `get_field_status` (`src/farmbench/tools/registry/observability.ts`, registry entry in `#observabilityToolEntries`), `get_soil_status` (`observability.ts:2295`), `get_soil_report` (`src/farmbench/tools/registry/observe.ts`, order 20, in `#observeToolEntries`), `get_nutrient_status` (`observability.ts:2565`), `get_nitrogen_balance` (`observability.ts:2655`). All phase `'*'`. | source-verified |
| Single registration | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on a duplicate at module load; no duplicate entry exists for these names. | source-verified |
| Provider-visible | `providerVisibleTools()` excludes only `placeholder: true` entries; none of these is a placeholder. `exportToolSchemas()` projects their hand-written/fallback schemas. | source-verified |
| Reachable | All are in domain `observe`, no `prerequisite`, no `available(state)` predicate, phase `'*'`; the observe domain is not in `DRY_RUN_DOMAINS` so `dry_run` is correctly absent. The canonical opening has one field (`F-001`) so `field_id` resolves. | source-verified |
| Executed | Handlers run directly over `FarmState` and mutate nothing. | source-verified |
| Effective | Readouts distinguish: total N/P/K and pH (`get_nutrient_status`), nitrate pool and daily mineralization/denitrification/leaching plus the persisted season ledger (`get_nitrogen_balance`), lime status/staleness and soil-test history with nitrate credit (`get_soil_report`), and field-stage/GDD context (`get_field_status`). | source-verified |
| Observable | `get_nutrient_status` names `fertilise_field` as the enabling tool; `get_nitrogen_balance` names `get_nutrient_status`; `get_soil_report` publishes `nitrateCredit` with `activeGrowingConditions`. | source-verified |
| Settled | Read-only; no ledger or NAV effect. | source-verified |

## Trace

- Tool entries: `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- Registry filter: `src/farmbench/tools/registry.ts#availableToolsForState`, `#exportToolSchemas`, `#providerVisibleTools`.
- Handlers: `getFieldStatus`, `getNutrientStatus`, `getNitrogenBalance`, `getSoilReport`.
- Engine reads: `src/farmbench/engine/soil.ts#waterFilledPoreSpace`, `#dailyNitrogenMineralizationKgHa`, `#dailyDenitrificationLossKgHa`, `#nitrateLeachingKgHa`; `src/farmbench/engine/soil-test.ts#soilTestResultAvailable`, `#soilTestNitrateCredit`, `#soilTestAgeDays`; `src/farmbench/engine/soil-grading.ts#limeStaleStatus`.
- Persisted truth: `field.soil` (nitrogen/nitrate/ammonium/pH), `field.soilTests`, `field.soil.nitrogenProcessLedger`.
- No scheduler/Night caller is involved; this stage is perception only.

## Gaps / limits

- `get_nutrient_status` does not itself publish ammonium-N, nitrate-N or organic matter; the nitrate pool arrives through `get_nitrogen_balance` and organic matter through other reads (it is echoed by the MRTN tool when a field is supplied). The information is available across the group, so this is not a defect.
- Runtime behavior was not re-probed; the verdict is source-only.
