# Findings and fixes — generator (generator infrastructure asset)

Ranked Critical / High / Medium / Low. Every finding names the exact file/symbol to change and a paired positive and negative regression scenario. All findings are **source-verified** in the current `src/`; none is a runtime claim.

| ID | Severity | Status | Title |
|---|---|---|---|
| GN-01 | Medium | Open | `report_grid_outage` advertises `extend`/`cause` but the dispatcher/provider cannot supply them |
| GN-02 | Medium | Open | Persisted `field.infrastructureServiceFactor` (includes the generator derate) has no live reader |
| GN-03 | Low | Open (historical GN-STATUS-FIELD-PARITY) | Observation asset rows carry fewer fields than `get_infrastructure_status` |

Critical: 0. High: 0. Medium: 2. Low: 1.

---

## GN-01 — `report_grid_outage` advertises `extend`/`cause` but neither is reachable

**Severity:** Medium (advertised capability dead / hidden state; the primary `days` outage path is intact)
**Evidence class:** source-verified

**Claim.** `src/farmbench/tools/registry/operations.ts#operationsToolEntries` registers `report_grid_outage` (order 79, `phase:'*'`) with a description that explicitly advertises "`extend=true` keeps the prior outage cause and the larger remaining count", and its handler reads `input['extend'] === true` and `stringArgAny(input,'cause')` (lines 937–945). But the tool has **no explicit `inputSchema`**; its generated provider keys are only `['action','days']` (`src/farmbench/tools/input-schema-fallbacks.json#tools.report_grid_outage`), and neither `extend` nor `cause` appears in `ALL_TOOL_ARG_KEYS`, `COMMON_TOOL_ARG_KEYS` or `registry.ts#VALIDATION_ARG_KEYS` (638–653). Generated mutation tools validate against `validationSchemaFor(domain, true)` with `additionalProperties: false` (`registry.ts:259–279, 876–885`), so an agent cannot express or dispatch either argument. The extension branch in `src/farmbench/engine/power-system.ts#reportGridOutage:277–305` is dead from the public surface.

**Exact fix.**
1. `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`report_grid_outage` entry, ~932–971): add an explicit closed `inputSchema` — `{type:'object', additionalProperties:false, properties:{ action:{type:'string'}, days:{type:'integer', minimum:1, maximum:MAX_OUTAGE_DAYS}, cause:{type:'string'}, extend:{type:'boolean'} }, required:['days']}` (import `MAX_OUTAGE_DAYS` from `power-system.ts`), or at minimum declare `cause`/`extend` through `schemaWithExtraArgs('report_grid_outage','operations',{cause:{type:'string'}, extend:{type:'boolean'}})`.
2. `src/farmbench/tools/input-schema-fallbacks.ts` — add `'extend'` and `'cause'` to `ALL_TOOL_ARG_KEYS` (1168–1191) or to `TOOL_ARG_KEYS_BY_NAME.report_grid_outage` so `VALIDATION_ARG_KEYS` and `handlerArgSurfaceFor` accept them; this keeps `unsupportedToolArgs` (`tool-validation.ts:134–160`) from flagging them.
3. Keep the existing `ignoredArgs` disclosure for a `cause` the engine normalizes.

**Regression scenarios.**
- Positive: with `gridUp:false` and `outageDaysRemaining:2`, dispatch `report_grid_outage {days:5, extend:true, cause:'derecho'}`; expect `OK`, `outageDaysRemaining:5`, `cause:'derecho'` preserved, `powerAvailable:false`, and the extension visible in `get_power_status`.
- Negative: dispatch `{days:2, extnd:true}` (typo) → `VALIDATION_ERROR`/`unsupportedArgs` naming `extnd`; dispatch `extend:true` while `gridUp:true` → no `ALREADY_OUT` refusal and no state corruption; `cause:'bogus'` still normalizes to `'unclassified'` and is disclosed in `ignoredArgs`.

---

## GN-02 — persisted `field.infrastructureServiceFactor` (includes generator derate) has no live reader

**Severity:** Medium (partial mechanic / persisted but consequentially dead state)
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (242–271) writes `field.infrastructureServiceFactor` from `#fieldInfrastructureServiceFactor` (210–233), which multiplies `#infrastructureKindFactor` over every in-scope asset kind. `INFRASTRUCTURE_SERVICE_DERATES.generator = 0` (159), so a failed or low-condition generator drives a field's persisted general derate to 0. A whole-tree search for `infrastructureServiceFactor` finds only: the `FieldState` declaration (16), `#infrastructureServiceFactor` (108–136), `#fieldInfrastructureServiceFactor`, the writer, and tool-level calls of the *function* in `src/farmbench/tools/registry/infrastructure.ts:445` — **no reader of the persisted `field.infrastructureServiceFactor`**. The live generator consequence is the separate power gate (`generatorInfrastructureFactor → powerAvailable`), so the general derate is a dead write. The same cross-asset seam is rated Medium in sibling packs (e.g. `prompt_results/entity-readiness/infrastructure/pump/findings-and-fixes.md#PU-GENERAL-DERATE-DEAD`, `../lane/...#LN-GENERAL-DERATE-DEAD`).

**Exact fix.** Choose one authority and make it honest:
1. Preferred — add a live consumer: in `src/farmbench/engine/work-windows.ts#assessWorkWindow` (or `src/farmbench/engine/scheduler/capacity.ts`), multiply usable field hours by `field.infrastructureServiceFactor ?? 1`, so a failed generator (or other asset) with a field scope degrades persisted work capacity; publish the same value in `get_infrastructure_status`/`observation.infrastructure.assets` (see GN-03).
2. Alternative — if the drainage-kind factor is the intended sole authority, stop writing `field.infrastructureServiceFactor` in `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (remove the `generalChanged` branch at 256–263 and the module augmentation at 14–18 and `#fieldInfrastructureServiceFactor`) and correct `lat.md/land-water.md`/`lat.md/tool-catalog.md` claims that a general field derate exists.

**Regression scenarios.**
- Positive: register a generator scoped to field F, fail it at Night, and assert a consumer (e.g. `assessWorkWindow` hours or `get_infrastructure_status.serviceFactor`) observes the persisted derate < 1; repair and assert it returns to 1 within the same tick.
- Negative: a healthy generator or no assets yields `field.infrastructureServiceFactor === 1` (or absent) and changes no production variable; fields without the seam are bit-identical and standard hashes unchanged.

---

## GN-03 — observation asset rows carry fewer fields than `get_infrastructure_status`

**Severity:** Low (localized schema/document drift; historical GN-STATUS-FIELD-PARITY)
**Evidence class:** source-verified; historical lead only

**Claim.** `src/farmbench/engine/observe-views.ts#projectInfrastructureView` builds `assets[]` rows with `{id, kind, conditionPct, dueDay, failed, floodProtected, floodProtectedThroughDay?, floodProtectedYearIndex?}` (2843–2856). `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries#get_infrastructure_status` publishes, for the same generator, `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `repairCostCents` and inspection stamps (424–468). `assetWatch` rows add `serviceState`/`enablingTool` but no due-day countdown; `observation.infrastructure.power` adds fuel. The prior audit's GN-STATUS-FIELD-PARITY remains accurate — this is a historical lead re-verified against current source, not new information.

**Exact fix.** `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (`assets` mapper, 2843–2856): mirror the status-tool row by adding `overdueDays: infrastructureOverdueDays(state, asset)`, `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)`, `repairCostCents: asset.repairCostCents`, `serviceFactor: infrastructureKindFactor(state, asset.kind, asset.fieldId)`, `serviceAvailable: asset.failed !== true && infrastructureServiceFactor(state, asset.kind, asset.fieldId) > 0`, and `enablingTool` (`repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue, otherwise `null`); include `lastInspectedDay`/`lastInspectedYearIndex` when present. Keep the row bounded and read-only. Reuse the same helpers the status tool uses so the two cannot drift.

**Regression scenarios.**
- Positive: at day 120 with a generator due day 100, `observation.infrastructure.assets[]` row and `get_infrastructure_status` row agree on `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor` and `failed`; `get_power_status` still carries fuel.
- Negative: a healthy generator at day 50 shows `enablingTool: null`, `daysUntilDue > 0`, `overdueDays: 0`, and both readouts agree; no phantom repair hint is published.

Back to the [pack index](README.md).
