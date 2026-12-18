# Stage 1 — Orientation

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days (1,460 ticks) · **evidence class: source-verified** (static only; runtime not re-probed).

**Stage verdict: Fully functional.** Every grounding read the persona needs is provider-visible and phase `'*'`: power state, rule/asset condition, infrastructure deadlines, machinery/fuel status, and the NAV/outage notices. No open finding lands at this stage; the previously reported `get_power_status` switch-condition gap is resolved in current source.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler → engine mutation | Observation / alert | Ledger/NAV | Evidence class |
|---|---|---|---|---|---|---|
| Grid state, kW/fuel/autoTransfer, outage days, installed load, switch condition, low-reserve alert | `get_power_status`, phase `'*'`, hand-written `inputSchema` (`generatedKwh`) | `operations.ts#operationsToolEntries` order 80 (L975–1043); no `available`/`prerequisite`/placeholder; provider-visible | Read-only; `powerAvailable`, `powerExportQuoteCents`, `lowGeneratorReserveAlert`, `standalonePowerSurplusKwh`, and switch condition from automation assets (L1001–1039) | `lowReserveAlert`, `outageHazard`, `lastNightExecutions`, `enablingTool:'settle_power_export'` | None (read-only) | source-verified |
| Standing rules, assets, condition/service-due, total load, backup capacity | `get_automation_status`, phase `'*'` | `operations.ts` order 78 (L878–929); generated schema, provider-visible, unguarded | Read-only; `automationLoadKw`, `automationLoadWithinBackup`, `automationServiceObservation`, `automationAssetConditionAlerts`, `boundAssetIdsForRules` | `conditionAlerts`, `service` days, load-vs-backup, camera note | None | source-verified |
| Infrastructure inventory, condition, due day, failed status, repair cost, enabling tool | `get_infrastructure_status`, phase `'*'` | `infrastructure.ts#infrastructureToolEntries` order 59.94 (L415–471); provider-visible | Read-only; `infrastructureOverdueDays`, `infrastructureFieldGate`, `infrastructureServiceFactor` | `daysUntilDue`, `serviceAvailable`, `waterServiceAvailable`, `blockingCode`/`enablingTool` for failed field assets | None | source-verified |
| Machine condition/hours, service countdown, fuel/cold regime, contractor quotes | `get_machinery_status`, phase `'*'` | `machinery.ts#machineryToolEntries` (L638–~730); provider-visible | Read-only; `machineHoursUntilService`, `contractorMarketView`, `machineGrounded`, `machineDelivered` | `hoursUntilService`, `dueInKm`, `grounded`, `delivered`, seasonal cold exposure | None | source-verified |
| Asset/inventory status, deadlines, alerts, opportunities | `get_observation`, `get_notices`, `get_work_orders`, `get_nav_breakdown` | `observe.ts`/`observability.ts`/`observability.ts#getNavBreakdown` (order 6.6), phase `'*'` (tool-catalog.md L15) | Read-only projections of persisted state | `buildObservation` merges payables, deadlines, alerts, notices, opportunities | Reconciled holding/forced NAV | source-verified |

## Complete trace

1. `TOOL_REGISTRY` (`tools/registry.ts#TOOL_REGISTRY` L844–905) sorts domain entries and asserts unique names (L908–917). `providerVisibleTools` (L968–970) admits entries with `placeholder !== true && agentSafe !== false` (`isAgentAdmitted` L962–964). `availableToolsForState` (L1054–1088) filters phase `'*'` reads into all five windows; none of the five orientation tools has an `available` or `prerequisite` predicate.
2. `get_power_status` reads `state.extendedSystems?.power` and derives `available` from `powerAvailable` (power-system.ts:233–242), `lowReserveAlert` from `lowGeneratorReserveAlert` (power-system.ts:803–826), and `installedSwitchConditionPct` from persisted `generator_auto_transfer` assets (operations.ts:1001–1005, 1015) — the previously drifting switch condition is now published from truth, **resolved**.
3. `get_automation_status` publishes the asset/rule layer from the same helpers the Night pass uses: `boundAssetIdsForRules`, `automationServiceObservation`, `automationLoadKw`, `automationLoadWithinBackup` (`automation-assets.ts:378–394, 647–690, 276–286`). No caller-supplied value can change what is shown.
4. `get_infrastructure_status` projects persisted `extendedSystems.infrastructure.assets` with per-kind `serviceFactor`/`serviceAvailable`, and names `repair_infrastructure_asset` or `inspect_infrastructure_asset` as the next enabling tool (infrastructure.ts:427–467).
5. `buildObservation` (`engine/observe.ts#buildObservation`) + `projectAutomationView`/`projectInfrastructureView` (`observe-views.ts:2706–2775, 2778+`) surface the desk cards; `enabling-tool-integrity.ts` validates every hint against provider-visible names. `get_nav_breakdown` reconciles holding/forced bases (`observability.ts:1472–1506`).

## Findings at this stage

- None open. Resolved: `get_power_status` installed-switch condition and purchase-install note (see `findings-and-fixes.md` → Resolved since prior audit).
