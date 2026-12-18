# Verification — transplant-nursery-farmer (v6 re-audit)

## Method and constraints honored

- **Source-first.** Findings were derived from current `src/farmbench` and the permitted design docs before consulting prior reports. `core_plans/_work/findings_index.jsonl`, `core_plans/_work/digests/C41b-scenario-perspectives.md`, `frontend_reports/102-transplant-nursery-farmer/report.md`, and `ux_playwright/specs/scenario-prompts/102-transplant-nursery-farmer.e2e.ts` were read only as **historical leads**.
- **No tests.** No `bun test`, npm test, CI, or check-chain command was run.
- **No provider/LLM.** No live model or LLM API was invoked.
- **No source modification.** Only the eight markdown reports in this folder were written. No source, test, catalog, config, or `lat.md/` file was changed.
- **No dispatcher probe.** The optional fixed-seed public-dispatcher probe was skipped (no explicit operator authorization). **Runtime behavior was not re-probed.** All findings are source-derived; none claims an observed dispatcher result.

## Label audit

| Label | Used for |
|---|---|
| **source-verified** | Every current finding and stage-trace claim, derived by reading current source/docs (including seed-independent arithmetic such as `20,000 < 42,000`). |
| **committed-artifact** | `docs/reference/scripted-year-baseline.json`, `frontend_reports/*`, `gameplay_ux_reports/*`, `core_plans/_work/*` — treated as dated evidence of intent, not proof of today's behavior. Not used to establish any open finding. |
| **runtime-probed** | **None.** No runtime probe performed. |
| **historical** | `F102-01` and the "no batch surface / only raw dispatcher tools" UX claims from the dated frontend report; recorded only in the "Resolved since prior audit" sections. |

## Design documents consulted

Per prompt §1: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Focused reading: `lat.md/crops.md#Greenhouse climate and IPM` (~195–207), `#Tillage strategy and field plans` (~128), `#Crop development`, `#Engine-authoritative settlement` (~209–217); `lat.md/lat.md` (index; no transplant-specific text); `lat.md/enterprise-economics.md#Varieties and soil grading` (~51–57); `lat.md/tool-catalog.md#Provider schema surface` (~164–168) and `#Crop and animal expansion` (~156–162); `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/scheduler.md`, `lat.md/error-model.md`, `lat.md/state-model.md`, `lat.md/invariants.md` for plumbing context. `plans/`, `deferred/`, and `lat.md/tests/**` were not used to establish current status.

## Source checks performed

| Check (prompt §4) | Symbol / search | Result |
|---|---|---|
| Registry entry count and shape | `grep 'raise_transplants\|plant_transplants'` over `src/farmbench` | Single canonical definition each in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (orders 153/154). `TOOL_REGISTRY#TOOL_BY_NAME` throws on duplicate names. No placeholder/shadow entry. |
| Provider visibility / schema export | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#isAgentAdmitted`, `#exportToolSchemas` | Both tools pass `placeholder !== true && agentSafe !== false`; exported schemas carry the declared properties. |
| Availability predicate | `#toolsForPhase`, `#availableToolsForState` | Phase `M/A/E`; no `available`/`prerequisite` field on either entry. Reachable in morning/afternoon/evening with no active-domain gate. |
| Boundary validation | `src/farmbench/runner/dispatcher.ts#invokeTool` (~1361–1381), `src/farmbench/runner/tool-validation.ts#validateToolArgs` (~252–327) | `normalizeToolArgKeys` → Ajv validation on `validationInputSchema` → `unsupportedArgs` policy. Closed schemas reject undeclared keys. Basis for `F102-04`. |
| Batch lifecycle | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#MAX_TRANSPLANT_BATCHES`, `#MAX_TRANSPLANT_CELLS`, `#useTransplantBatch`, `#advanceTransplantNight`, `#transplantAlerts` | All live. Bounded/unique batches; nightly health drift; readiness/health alerts; expiry pruning; no zero-health guard (`F102-02`). |
| Hand-off into real work order | `#cropAnimalExpansionToolEntries` (154) → `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder({requireRunnable:true})` | Live and transactional: `QUEUED`/non-bound → `PLANTING_NOT_BOUND`, original state returned; only bound orders consume the batch. No direct-seed substitution. |
| Population feasibility | `#seedPopulationOutcome` (~117–165), `#createZonedPlantingWorkOrder` (~2054–2066), `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, crop catalog JSON, `src/farmbench/engine/scenario.ts` (`acres: 40`) | **Source-derived impossibility** on the recorded opening: `MAX_TRANSPLANT_CELLS=20_000` < 20% of target on 40 ac for every supported crop (`F102-03`). Seed-independent. |
| Zone selector from transplant tool | `#cropAnimalExpansionToolEntries` (154) schema/handler; `src/farmbench/engine/zone-fanout.ts#parseZoneScope` (~82–137); `define_management_zones` in `advanced-systems.ts` | No `zoneId`/`zones` admitted or forwarded → whole-field scope always; `define_management_zones` cannot reduce total field acreage. `F102-03` has no in-tool recovery path. |
| Health reaches stand | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (~942–954, 1015–1019, 1226–1248), `src/farmbench/engine/crop-zone-commit.ts` (~837–857) | `transplantHealthPct`/`effectData.transplantHealthFactor` multiply population and fold into establishment bonus; markers cleared at settlement. `F102-01` resolved. |
| Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (~544–546) | `advanceTransplantNight` is called in the real Night domain pass. |
| Observation / alert callers | `src/farmbench/engine/observe-views.ts#buildObservation` (~5899–6029), `src/farmbench/tools/registry/greenhouse.ts` (~255–275), `src/farmbench/engine/transplants.ts#transplantAlerts` | Live callers publish batches, forecasts, health, alerts, deadlines. |
| Cancellation/settlement recovery | `src/farmbench/engine/transplants.ts#restoreTransplantBatchAfterAbandonedPlanting`; callers in `registry/scheduler.ts`, `engine/scheduler/index.ts#failCropSettlement`, `engine/scheduler/carry-over.ts` | Live; restores snapshot and clears markers before any stand is planted. |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts` (~176–196), `src/farmbench/engine/state/field-state.ts` (transplantBonusPct) | Batch cap, sequence, cells, readyDay, health validated. |
| NAV / settlement | `src/farmbench/engine/scoring.ts` (`structures` bucket), `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `src/farmbench/engine/markets.ts#spotQuoteForLot`/`#sellSpotLot` | Structure is an NAV asset; plug cost is a ledger event; sale uses shared engine quote. No transplant-specific mint path found. |
| Dead helpers | repo-wide grep for `transplantWeatherFactor`, `zoneStandPlanterParity` | Definition-only: `F102-05`, `F102-06`. Note `#transplantEstablishmentPreview` uses the private `#weatherFactorForNightMin`, so weather logic is live but the exported authority is not. |

## Re-check of the prompt's "resolved" items

| Item | Current source evidence | Status |
|---|---|---|
| Hand-off live through `createPlantingWorkOrder`, no direct-seed substitution | `#cropAnimalExpansionToolEntries` (154) + `#createPlantingWorkOrder` `options.transplantBatch` early return (`seedCostCents:0`, `seedSettlementRequired:false`) | Resolved |
| `replantRecommended` counts as failed stand | `createPlantingWorkOrder` `failedStand` expression | Resolved |
| `TRANSPLANT_CROPS` gained flowers | `cut_flowers`, `sunflower_flowers` entries | Resolved |
| `F102-01` health field / nightly drift / banked health / population scaling | `#TransplantBatchState.healthPct`, `#advanceTransplantNight`, `#useTransplantBatch`, `#applyPlantCompletion` | Resolved |
| `F102-02` zero-health plantable; weather factor 0.9–1.0 | `#useTransplantBatch` (no health guard), `#weatherFactorForNightMin` | **Still open, confirmed at current symbol owner** |

## Known limitations

- Because the dispatcher probe was skipped, this audit proves the **impossibility** at stage 2 (a source-derived bound: `20,000 < 42,000`) but does not claim to have observed a tool call returning `VALIDATION_ERROR`. No committed artifact is used to bridge that gap.
- Two-cycle profitability is reported as an upper-bound reconciliation from catalog constants, not as a settlement; stress, grade, market quote, and labour/machine costs are not simulated here. It is moot while `F102-03` blocks the first cycle.
- Out of scope per prompt §5: farmer home life/succession, unrelated tech trees, and management simulation of hired labour (treated only as a capacity input). `define_management_zones` was checked solely as a possible recovery path for `F102-03`, not audited as its own tech tree.
