# Stage 1 - Identity and profile

**Verdict: Fully functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening (`buildStartingState`, year 0 day 1, 10,000,000¢ cash), 365-day horizon. No runtime probe: dynamic rows are *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | No dedicated tool. The asset is bought by `buy_automation`, configured by `set_automation`, read by `get_automation_status`/`get_power_status`, serviced by `service_automation`, resold by `sell_automation`. | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`buy_automation` order 76, `set_automation` 59.5, `service_automation` 77, `get_automation_status` 78, `report_grid_outage` 79, `get_power_status` 80) | source-verified |
| Registration/availability predicate | Exactly one registry entry per tool; `buy_automation` has no `available`/`prerequisite` predicate and phase `M/A/E`; name uniqueness is asserted at registry construction. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (lines 844-905), `#TOOL_BY_NAME` (908-917), `#isAgentAdmitted` (962-964) | source-verified |
| Handler | `buy_automation` resolves `assetKind`/`kind`, calls the engine purchase, and echoes only profile-derived numbers. | `src/farmbench/tools/registry/operations.ts` lines 712-739 | source-verified |
| Engine mutation | The profile row is the only source of the asset's numbers; `buyAutomationAsset` copies `capitalCents` into the ledger and `generationKw`/`fuelReserveL` into `installGenerator`. | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (141-153), `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (192-239) | source-verified |
| Scheduler/Night caller | The profile's `ruleKind: 'security'` and residual labour are read at Night by `runNightAutomations`. | `src/farmbench/engine/automation.ts#runNightAutomations` (559-560, 743-802) | source-verified |
| Persisted state/invariants | Asset record: `id`, `kind`, `installedYearIndex`, `installedDay`, `conditionPct`, optional `linkedId`/`lastMaintenanceYearIndex`; cap 20, known kind, condition 0-100. | `src/farmbench/engine/automation-assets.ts#AutomationAssetState` (36-50), `#MAX_AUTOMATION_ASSETS` (58), `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (350-366) | source-verified |
| Observation | `get_automation_status` publishes condition, `serviceDue`, `wornOut`, `enablingTool`, load and full `profiles`; the observation desk publishes condition/service/rule-bound state. | `src/farmbench/tools/registry/operations.ts` lines 884-926; `src/farmbench/engine/observe-views.ts#projectAutomationView` (2706-2776) | source-verified |
| Ledger/NAV settlement | Capital is one `equipment` debit / `cash` credit; NAV carries `capitalCents × condition/100` in the `automationAssets` bucket. | `src/farmbench/engine/automation-assets.ts` lines 192-208; `src/farmbench/engine/scoring.ts#automationCapitalCents` (349-359) | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `generator_auto_transfer` is a published kind (9 kinds total). | `AUTOMATION_ASSET_KINDS` entry 8 of `automation-profiles.ts`. | source-verified |
| Capital 2,800,000¢, maintenance 160,000¢/yr, load 0 kW, saved 0 h/day, still required 0.1 h/day, min scale 0 acres, rule `security`, generation 20 kW, fuel 200 L. | `generator_auto_transfer` profile row, `automation-profiles.ts` lines 141-153. | source-verified |
| `MAX_AUTOMATION_ASSETS` is 20. | `automation-assets.ts` line 58. | source-verified |
| `scaleFor` counts head/acres from persisted state, never a caller value. | `scaleFor` (78-108) reduces `state.livestock[].head` / `state.fields[].acres`; `scaleForAsset` (116-138) only adds filters. | source-verified |
| Every purchase number is profile-derived. | Handler echoes `profile.*` (`operations.ts` 733-739); install reads `profile.generationKw`/`fuelReserveL` (`automation-assets.ts` 232-237). | source-verified |
| The asset's automation load is 0 kW, so it never adds backup load. | `AUTOMATION_POWER_KW` derived from `powerKw` (`automation-profiles.ts` 189-198); `installedAutomationLoadKw` (`power-system.ts` 160-167). | source-verified |

## Findings

No stage-1 finding. The profile is complete, bounded and internally consistent. The only observation is that `scaleBasis: 'acres'` with `minScale: 0` makes the scale gate a tautology for this asset (see stage 2), which is the documented profile rather than a defect.
