# Verification — 27 irrigation and water rights

Method: manual source audit only (`read`/`grep`/`glob`). No bash, tests, lint, typecheck, `lat check`, scripts, or providers. Runtime **not re-probed**; claims are **source-verified**, **committed-artifact**, or **historical** (prompt F27-01 note re-derived).

## §1 coverage

Direct `lat.md/` listing verified (59 md; `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` absent). Read: `land-water.md` §§Water rights/Irrigation hazards and frost/Irrigation timing/Farm utilities/Water operations/Drainage, `crops.md` §§Soil/Crop development/Yield and harvest (in prompt-25 pass), `weather.md` §§Daily weather/Forecasts/Field weather/Work windows, `crop-operations.md` §§Nutrient uptake/Hauling and storage/Valuation and moisture, `finance.md` §§Ledger/Night settlement, `scoring.md` §§NAV and outcomes, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, root `README.md` + `CHANGELOG.md`.

## Dispatcher spine (verified)

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` (includes `waterToolEntries`, `waterOpsToolEntries`, `cropAnimalExpansionToolEntries`, `fieldWorkToolEntries`), `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/dispatcher.ts#invokeTool`.

## Caller / dead-symbol checks (grep over `src/farmbench`)

| Symbol | Finding |
|---|---|
| `acquireWaterRight` | Caller: `buy_water_right` handler only (engine helper, no public tool of that name — as prompt requires) |
| `checkIrrigationFeasibility` | Caller: `assertIrrigationOrderGates` shared by `irrigate_field`/`schedule_irrigation`/`schedule_fertigation` (lat.md §Water rights) |
| `applyIrrigateCompletion` | Caller: `applyCropWorkOrderCompletion` dispatch (`crop-completion.ts:1648`) — scheduler-live |
| `applyWinteriseCompletion` | Caller: crop-completion dispatch (1652) + direct close-out in creator; stamps only, tool bills |
| `settleVariableIrrigation` / `variableIrrigationFactor` | Caller: `applyIrrigateCompletion` (zone path / no-zone fallback respectively) |
| `setVariableIrrigation` | Caller: `set_variable_irrigation` tool; bounds (≤6 zones, known ids, 0.5–1.5, no duplicates) verified in code |
| `sensorIrrigationAdvice` | Caller: `schedule_irrigation` tool; hidden moisture not published |
| `createIrrigateWorkOrder` / `createFertilizerWorkOrder` | Callers: field-work irrigate entry, schedule_irrigation, schedule_fertigation (atomic booking + rollback verified by reading handler) |
| `armFrostProtection` / `advanceWaterOpsNight` | Arm: `manage_water_ops frost`; Night: labor-system pass (`labor-system.ts:843`) — **live** |
| `servicePivot` / `setDrainageOutlet` | Callers: `manage_water_ops pivot/outlet` actions |
| `frostProtectionOutcome` / `frostGuardActiveOn` | Callers: `advanceWaterOpsNight` + status read |
| `winterisationStatus` / `burstPipeOutcome` | Callers: winterise creator, Night agronomy burst stampers (`agronomy-field-weather.ts:256`, `agronomy-charges.ts:31` grep-verified), `applyIrrigateCompletion` burst gate via `applyBurstFromField` |
| `fieldWaterBudgetView` | Caller: `get_water_status` projection (read-only) |
| `etDeficitYieldFactor` / `WATER_STRESS_KY` | Live yield path (lat.md/crops confirms legacy `waterStressFactor` is advisory-only — not credited) |
| `assertSensingMarketingWaterState` | Invariant hub entry (`invariants-sensing-marketing-water.ts:70`, `assertWater` 355) |
| `boundedFieldSetback` / `withFieldSetbacks` | Exist (water-rights.ts:1403/1425, prompt's new symbols verified present) |
| `frostHarvestGateForField` | Exists (water-operations.ts:718) |

No cited symbol was missing. Methods with no live caller found among audited paths: none asserted as implemented; advisory-only helpers explicitly labelled in lat.md (e.g. `waterPriorityAdvisory`, legacy `waterStressFactor`) were not counted as loops.

## Schema admission spot-checks

- `buy_water_right`: required alternatives in `registry.ts#REQUIRED_TOOL_ARGS` + `CROSSFIX_HANDLER_ARG_KEYS` (`sourceId/source_id/source`) — admitted.
- `irrigate_field`: hand schema via `schemaWithExtraArgs` + zone props; `mm/depthMm/depth_mm` handled in creator.
- `manage_water_ops`: hand schema via `schemaWithExtraArgs('manage_water_ops','water',…)` with action enums frost/trough/pivot/outlet/status.
- `set_variable_irrigation`: `rates` typed array (≤6) in fallback typed args; engine re-validates bounds.

## Arithmetic re-derived (source only)

- Well capacity: `capacityLpm × 1440 × condition/100 × (1−severity×0.25) / (acres × 4046.8564224)` mm/day (`wellCapacityMm`).
- Volume: `mm × acres × 4046.8564224` litres; energy `ML/efficiency × 1.8 kWh/ML × tariff¢`.
- F27-01 worked example: 20mm, factors 0.5/0.5 → soil +10mm (×deliveryFactor), rights/energy charged on 20mm. Stage ceiling: corn flowering 1.5 (`IRRIGATION_STAGE_WEIGHTS`).
- Winterise 6,000¢ before day 280 vs burst 65,000¢ + 21-day outage; frost arm 18,000¢, survival ≤0.85 (`frostProtectionOutcome` per lat.md).

These prove bounds and the F27-01 divergence only — not dispatcher success in any run.

## Prior-ID disposition

- F27-01 (prompt: still open High) — **confirmed still reproduces** in current source (Stage 4 analysis). Note the in-code comment now frames full-depth charging as intentional; the prompt gate (saved water counted once) still fails.
- F27-02…F27-05 are this audit's new findings (repurchase reset, caller stage/uniformity + free pivot service, stage-weight water creation, acres/regression-arg handling).

## Not verified (explicit)

Runtime dispatch/Night ordering for any seed; full bodies of `get_weather_forecast`/`get_climate`/`get_upcoming_obligations` (existence/registration verified, semantics spot-checked via lat.md); NAV bucket treatment of water rights beyond the land/cash posting (grep found no VRI/water-specific NAV bucket in scoring).
