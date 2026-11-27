# Stage 5 — Frost and winter

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `armFrostProtection`, `servicePivot`, `setDrainageOutlet`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`. | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `manage_water_ops action=frost\|pivot\|outlet\|status`, `winterise_irrigation`, `plant_field` frost gates/overrides. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | Frost arm derives crop from persisted `field.cropStand`, checks `frostProtectionEligibility`, and pays the published cost; pivot service and drainage outlet mutate water-ops state. | `advanceWaterOpsNight` resolves same-day arms against actual `dailyWeather().tMinC` from `labor-system.ts`; winterisation and burst-pipe gates apply in agronomy Night. | `state.extendedSystems.waterOps.frostArms`, `field.frostGuardOrdinal`, winterised day/year and burst-until-day. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`; `src/farmbench/engine/water-operations.ts#armFrostProtection`; `src/farmbench/engine/water-rights.ts#frostProtectionOutcome`; `src/farmbench/engine/water-rights.ts#winterisationStatus`; `src/farmbench/engine/water-rights.ts#burstPipeOutcome` | source-verified | Fully functional |

## Gate assessment

Source-verified: same-day frost-arm resolution, actual-temperature outcome, pivot service, controlled drainage, day-280 winterisation and burst-pipe refusal/repair are live. Alerts are published through observation.

No current source-verified finding is recorded for this stage. Prior-audit claims marked historical in [verification.md](verification.md) were re-derived from current source.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
