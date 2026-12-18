# Findings and fixes — frost protection, winterisation and burst pipe

All findings below are **source-verified** against the current tree. No finding was established by a runtime probe. Severities follow the prompt's rubric: Critical / High / Medium / Low.

## Finding summary

| ID | Severity | Title | Status |
|---|---|---|---|
| FW-01 | Medium | Winterisation alert and `dueCount` fire on dryland fields with no irrigation system | **Open (re-verified)** |
| FW-05 | Medium | `frostHarvestGateForField` has no live caller; documented perennial-block frost fallback is dead | **Open (re-verified)** |
| FW-06 | Medium | No proactive burst alert; an active burst is only discoverable by attempting irrigation or reading status | **Open (re-verified)** |
| FW-07 | Low | `set_field_setbacks` provider schema cannot express the three setback distance arguments | **New (source-verified)** |
| WF-01 | Low | `buy_water_right` `acres` argument is a no-op (right and price always use `field.acres`) | **Open (re-verified)** |

Counts: **0 Critical, 0 High, 3 Medium, 2 Low**. No money-mint, state-corruption or harness-crash path was found in the hazard chain.

---

## FW-01 — Medium — winterisation alert and `dueCount` include dryland fields

- **Where**: `src/farmbench/engine/observe-alerts.ts:1275-1293` (field alert) and `src/farmbench/engine/observe-views.ts:2938-2950` (`observation.extendedSystems.winterisation.dueCount`). Both call `winterisationStatus(...)` for every field and act on `.overdue` with no `hasIrrigationSystem(...)` guard.
- **Why**: after day 280 every unstamped field — including a field with no water right, no well and no pivot — raises a high-severity alert titled “irrigation is not winterised … call `winterise_irrigation`”, and inflates `dueCount`. The real recovery tool does gate correctly (`tools/registry-work-orders.ts:2458-2472` returns `NO_IRRIGATION_SYSTEM`), so the agent follows an alert into a guaranteed rejection. Real overdue irrigated fields are diluted.
- **Contrast (working paths)**: `tools/registry/infrastructure.ts:606-615` (`get_winterisation_status`), `engine/agronomy-field-weather.ts:250-259` (Night burst stamping) and `manage_water_ops action:winterise` (`tools/registry/water-operations.ts:58-81`) all apply `hasIrrigationSystem` first.
- **Exact fix**: in `observe-alerts.ts` wrap the `winterisationStatus` block in `hasIrrigationSystem({ water: state.water, fieldId: field.id, ...(field.pivotUniformityPct === undefined ? {} : { pivotUniformityPct: field.pivotUniformityPct }) })` (import from `engine/water-rights.ts`); in `observe-views.ts` add the same predicate to the `dueCount` filter. Keep the alert id `winterisation:${field.id}` and severity unchanged.
- **Positive regression**: with one irrigated overdue field and one dryland field after day 280, only the irrigated field produces a `winterisation:*` alert and `dueCount === 1`.
- **Negative regression**: an overdue irrigated field still produces exactly one high-severity alert naming `winterise_irrigation`; a field winterised this year produces none.

## FW-05 — Medium — field-level frost harvest gate has no live caller

- **Where**: `src/farmbench/engine/water-operations.ts:810-842` (`frostHarvestGateForField`). A repo-wide grep finds no caller outside its own definition (only `frostHarvestGate` at `weather.ts:1471` is called elsewhere).
- **Why**: `lat.md/crops.md:152` documents this helper as the settlement-facing harvest frost gate that “falls back to the perennial block's crop id when a field has no annual stand”. In the live harvest paths, frost gating calls `frostHarvestGate` directly with `stand.cropId` (`tools/registry-work-order-harvest.ts:533` and `:874`; `tools/registry-work-orders.ts:1087`; `tools/registry/info-advice.ts:140`). Annual stands are therefore gated, but a pure perennial block (no `cropStand`) gets no field-level frost verdict from this helper — the advertised fallback is dead.
- **Exact fix**: route the three harvest-path calls through `frostHarvestGateForField(field, forecastMinC, frostOverride)` instead of `frostHarvestGate({ cropId: stand.cropId, ... })`; keep `assertFrostHarvestGateParity` in the wrapper. Alternatively delete the helper and the `crops.md:152` fallback claim if perennial-block frost-at-harvest is intentionally out of scope.
- **Positive regression**: with a sub-zero forecast on a field whose only crop is a hardiness-table perennial block, `harvest_field` returns `FROST_RISK` with `requiresOverride: true` and a `qualityRisk`.
- **Negative regression**: a warm forecast on the same block leaves the harvest verdict ungated, and an annual stand's existing harvest frost verdict is unchanged.

## FW-06 — Medium — no proactive burst alert

- **Where**: `src/farmbench/engine/observe-alerts.ts` has no `burstActive`/stamp alert (grep: only the winterisation message at `:1290`; `PIPE_BURST_ACTIVE` appears solely in the rejection sentence at `:3314` and enabling-tool map at `:3335`). `water-operations.ts#waterOpsAlerts` (`:1092-1132`) emits frost-arm and frozen-trough alerts only. `waterOpsAlerts` result type has no `enablingTool` field.
- **Why**: a burst lasts `BURST_REPAIR_WINDOW_DAYS = 21` crop-year days and physically blocks irrigation (`checkIrrigationFeasibility` `:733-748`, `applyIrrigateCompletion` `:1745-1760`). The agent must first attempt a blocked irrigation or open `get_water_status`/`get_winterisation_status` to learn it happened. The Night notice `NOTICE-BURST-PIPE-<field>-<year>` (`agronomy-field-weather.ts:277-297`) exists but is a notice, not an alert with the repair tool.
- **Exact fix**: add a `kind: 'event'`, `severity: 'high'` alert in `observe-alerts.ts` for each field where `burstActive(field, clock)` holds, id `burst:${field.id}`, message naming `repair_burst_pipe` and `remainingWindowDays = field.burstUntilDay - (clock.yearIndex*365 + clock.day)`, `enablingTool: 'repair_burst_pipe'`. Add the same `enablingTool` field to the `waterOpsAlerts` row type and map it to `repair_burst_pipe` for a burst row.
- **Positive regression**: the Night after an unwinterised irrigated field freezes, exactly one high-severity `burst:<fieldId>` alert appears with `repair_burst_pipe` and a 21-day countdown.
- **Negative regression**: after `repair_burst_pipe` clears the stamp, the alert disappears; a winterised field never raises it.

## FW-07 — Low — `set_field_setbacks` provider schema omits its three distance arguments

- **Where**: `src/farmbench/tools/registry/water.ts:593-711` registers `set_field_setbacks` with no hand-written `inputSchema`; the handler reads `distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`, `waterClass` and `permanentVegetatedBufferFt`. `input-schema-fallbacks.json` has no `tools.set_field_setbacks` entry, and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199+`) carries neither `distanceToWaterM` nor its siblings, so `fallbackInputSchema` cannot advertise them. Dispatch validation does accept them through the broad `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1168`, `registry.ts:640`).
- **Why**: the tool advertises “Record bounded distances to water, well and house”, but a structured provider caller cannot express those arguments; only catalog-derived defaults (`fieldSetbackDistancesFromFeatures`, `water-rights.ts:1503`) can ever be used. The settlement gate itself is live (`fieldWaterSetbackCheck` efficacy 0.7), so the hazard chain is not blocked — this is localized schema drift.
- **Exact fix**: add `set_field_setbacks: ['fieldId','field_id','distanceToWaterM','distanceToWellM','distanceToHouseM','waterClass','water_class','permanentVegetatedBufferFt','permanent_vegetated_buffer_ft']` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` (or declare a closed `inputSchema` on the tool), then regenerate the provider manifest.
- **Positive regression**: the exported schema for `set_field_setbacks` admits all three `distanceTo*M` keys and a call setting `distanceToWellM: 20` persists it and trips `fieldWaterSetbackCheck.breach` on a >15 mm pass.
- **Negative regression**: an unknown key still fails with `VALIDATION_ERROR`/`unsupportedArgs`; omitting distances still falls back to parcel catalog values.

## WF-01 — Low — `acres` argument on `buy_water_right` is a no-op

- **Where**: `src/farmbench/tools/registry/water.ts:339-372` reads `acres`, validates it, then echoes it in `ignoredArgs` (`:361-367`) while price (`:368-372`) and `acquireWaterRight` (`water-rights.ts:325-333`) both use `field.acres`.
- **Why**: harmless but misleading; an agent that buys “10 acres” on a 40-acre field is charged/limited for 40 acres. It is echoed, so not a silent ignore, but it cannot change the right.
- **Exact fix**: either drop `acres` from the provider schema and handler validation, or make the handler return a `warnings[]` entry stating `acres` is informational and the field acreage governs, keeping the echo.
- **Positive regression**: a call with `acres: 10` on a 40-acre field posts exactly the field-acres price and returns `ignoredArgs`/warning.
- **Negative regression**: a caller-supplied `acres` above `field.acres` continues to fail validation (`:340`).

---

## Resolved since prior audit (do not re-report as open)

Re-verified from current source; these were open/drift in earlier audits and are now correct:

- **WF-08 (frost hardiness drift)** — resolved. `FROST_CROP_HARDINESS_C` lives in `engine/weather.ts:55`, is re-exported by `water-rights.ts:1260`, and `FROST_TENDER_CROPS` is derived from its key set (`water-rights.ts:1297-1299`). `frostPlantingGate` has a live caller at `tools/registry-work-order-planting.ts:192` and is consequential (`:1549-1589` → `crop-completion.ts:954`).
- **RESOLVED-2/4 hold** — `frostGuardActiveOn` (`water-rights.ts:2102`) is the live predicate used by `water-operations.ts#advanceWaterOpsNight:485` and `tools/registry/water-operations.ts:378` (status). `applyWinteriseCompletion` is wired both at direct completion (`tools/registry-work-orders.ts:2583`) and at queued completion (`engine/crop-completion.ts:1773`). No inline duplicate remains in those two water paths (a behaviorally identical inline comparison remains in `engine/agronomy.ts:1864-1868` — see Low note).
- **`MAX_FROST_ARMS_PER_NIGHT`** — exported at `water-operations.ts:76` (= 4), enforced at `:398-409` and published in `manage_water_ops status` at `tools/registry/water-operations.ts:365-372`.
- **`get_winterisation_status` / `repair_burst_pipe` registration** — now registered exactly once each in `tools/registry/infrastructure.ts:593` and `:653` (the prior audit's `observe-alerts.ts` line references are stale). `get_winterisation_status` correctly filters with `hasIrrigationSystem`.

## Low notes (not formal findings)

- **Inline frost-guard duplicate**: `engine/agronomy.ts:1864-1868` recomputes `frostGuardOrdinal === yearIndex*365 + day - 1` instead of calling `frostGuardActiveOn`. Behaviorally identical across the year boundary; a maintenance-only drift. Fix: import and call `frostGuardActiveOn(field.frostGuardOrdinal, yearIndex, day)`.
- **`get_winterisation_status` accepts `fieldId` but ignores it** (`tools/registry/infrastructure.ts:593-648` reads every irrigated field). Declared-but-unused argument; harmless because the readout is farm-wide by design.
- **`schedule_irrigation` declares `mm` but ignores it** (`tools/registry/crop-animal-expansion.ts:300-332` uses `advice.advisedMm`). Declared-but-unused argument; the tool is advisory-by-moisture by design.
- **No reclaimed source in the catalog**: `catalog/data/water/water.json` ships only `domestic_well` (well) and `river_surface_right` (surface). The 10% reclaimed drought cut in `waterSourceDroughtAvailability` (`catalog/water.ts:75`) is therefore unreachable in the shipped catalog — documented behavior present in code, not a defect in the hazard chain.

## Economics

**Not verifiable.** No authorized fixed-seed dispatcher probe was run. Source-derived prices only: winterisation 6,000¢ (`WINTERISATION_COST_CENTS`), frost arm 18,000¢ (`FROST_PROTECTION_COST_CENTS`), burst bill 65,000¢ (`BURST_PIPE_REPAIR_COST_CENTS`), right price `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` (`tools/registry/water.ts:368-372`), energy at the catalog tariff (surface 11¢/kWh, reclaimed 10¢/kWh, well 12¢/kWh via `right.energyCostCentsPerKwh` at `water-rights.ts:1920-1926`). These prove a priced seam exists; they do not prove a profitable 365-day run or an entity-level cost/benefit result.
