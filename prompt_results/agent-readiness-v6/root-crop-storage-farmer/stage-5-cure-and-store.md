# Stage 5 — Cure and store

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `rootQuantityCwt`, `rootOccupancyCwt`, profile `handling_class=root` and curing fields; `advanceStoredCropQuality` applies the clamp multiplier at Night. | `src/farmbench/tools/registry/storage.ts#storageToolEntries` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `build_root_storage`, `store_root_crop`; `manage_storage prep_bin` is a bushel-bin action and is not used here. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `store_root_crop` validates root profile, structure capacity in cwt/short tons and posts storage cost; caller `clampCondition` sets persisted regime (F24-01). | `advanceStoredCropQuality` is called from `agronomy.ts`; `market-system.ts` explicitly skips root weight units to avoid a second shrink/debit. | `state.structures`, `state.inventory` lots with `storageQuality`, `ROOT_HOLDING_WINDOW_EXCEEDED` alert. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`; `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/catalog/data/grain-handling.json` | source-verified | Partially functional |

## Gate assessment

Source-verified capacity/weight conversion and single-writer Night decay. F24-01 is a caller-trusted protection label with no cost or structure gate.

## Findings touching this stage

- **F24-01 (High):** `store_root_crop` accepts `clampCondition` (protected/warm/wet/frozen) or `frostProtection:true` from the caller and persists it on `storageQuality` with no structure, asset or cost requirement. `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` maps that label to 1 / 1.8 / 2.4 / 3 monthly loss, so a caller can self-declare `protected` and avoid spoilage for free.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
