# Stage 1 — Machine authority (pivot seam)

Verdict: **Fully functional** [source-verified]. The mechanic and its factor are live and correctly wired. Its NAV consequence is tracked separately as SEAM-03 in Stage 5 / `findings-and-fixes.md`.

Claim under test: `servicePivot` restores the documented gain and `pivotUniformityFactor` publishes uniformity; a broken pivot cannot act as a functioning applicator.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | Single registry entry `manage_water_ops` at order 105.1, domain `water`, phase `M/A/E`; `src/farmbench/tools/registry/water-operations.ts:85-96`. No `placeholder`, `agentSafe: false`, `prerequisite` or `available` predicate on the entry, so it is provider-visible via `providerVisibleTools()` and state-admitted via `availableToolsForState()` (`tools/registry.ts:962-969, 1054-1088`). `action` enum includes `'pivot'` (`water-operations.ts:34-56`). |
| Reachable | Pass | `pivot` case resolves `fieldId`/`field_id` (`water-operations.ts:215-217`); gate requires an actual irrigation system — `hasIrrigationSystem(...)` OR `parcelSupportsIrrigation(field.parcelFeatures)` — refusing `NO_IRRIGATION_SYSTEM` with `enablingTool: buy_water_right` (`water-operations.ts:672-693`); cash gate `INSUFFICIENT_FUNDS` (694-696); idempotent `ALREADY_CONTAINED` at `>=100` (697-700). No hidden caller-forged value is read. |
| Executed | Pass | `manage_water_ops action:pivot` calls `servicePivot(state, fieldId, state.clock)` synchronously (`water-operations.ts:217`); handler mutates state directly and the dispatcher commits the replacement. No scheduler/Night step is needed for the service itself. |
| Effective | Pass | `servicePivot` sets `pivotUniformityPct` to `PIVOT_MAINTAINED_UNIFORMITY_PCT = 95` when unmetered, else `min(100, current + PIVOT_SERVICE_GAIN)` where `PIVOT_SERVICE_GAIN = 8` (`water-operations.ts:659, 703-706, 718-721`). `pivotUniformityFactor` (`water-rights.ts:987-1005`) returns factor 1 at `>=85%`, else `max(0.5, 0.55 + pct/200)`; `walkPivotInspection` publishes the under-watered share; a clogged pivot (<70%) is degraded, not silently full-rate. |
| Observable / recoverable | Pass | `manage_water_ops action:status` publishes `pivots[]` (`water-operations.ts:388-393`); `inspect_pivot` (field-work.ts:503+) walks nozzles; `fieldDecisionProjection.waterService` publishes `pivotUniformityPct`, `pivotUniformityFactor`, `pivotClogged` with `basis: 'advisory-projection'`, `settlementInput: false` (`observe-alerts.ts:3873-3880`). Refusals are typed with enabling tools. |
| Settled / durable | Partial | Service posts 6,000c (`PIVOT_SERVICE_COST_CENTS`, `water-operations.ts:61`) as a `repairs` debit/cash credit via `pay()` (707-713) and persists `field.pivotUniformityPct`. No asset/NAV credit is posted — SEAM-03. |
| Repeatable / economical | Pass (technical) | Re-service is refused at 100% (`ALREADY_CONTAINED`, non-destructive); a second service below 100% charges again and raises uniformity monotonically. Economic viability not probed. |

## Complete trace

- **Public tool / action / schema:** `manage_water_ops`, `action: 'pivot'`, `fieldId` (alias `field_id`); `inputSchema` = `waterOpsInputSchema` (`water-operations.ts:46-56`), which adds `action`/`verb` enums.
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:844-905`) sorts by order; `providerVisibleTools()` (968-970) and `availableToolsForState()` (1054-1088) gate by admission/phase/domain only.
- **Handler:** `waterOpsToolEntries` `case 'pivot'` (`water-operations.ts:215-256`).
- **Engine mutation:** `servicePivot` (`water-operations.ts:662-724`) → `pay()` ledger debit `repairs`/credit `cash`, sets `field.pivotUniformityPct`.
- **Scheduler / Night caller:** none for service; the factor is read at completion by `applyIrrigateCompletion` (`water-rights.ts:1870, 1875`) via `pivotUniformityFactor` and `walkPivotInspection`.
- **Persisted state / invariants:** `field.pivotUniformityPct` (0–100), ledger entries; `assertWater` invariants govern the well, not the pivot marker.
- **Observation / alert:** status `pivots[]`, `inspect_pivot`, `fieldDecisionProjection.waterService`; overdue winterisation warning with `enablingTool: winterise_irrigation` when past day 280 (`water-operations.ts:235-244`).
- **Ledger / NAV settlement:** 6,000c posted once per service; no NAV bucket for the serviced pivot (SEAM-03).
- **Exact source symbols:** `src/farmbench/engine/water-operations.ts#servicePivot`, `#PIVOT_SERVICE_GAIN`, `#PIVOT_SERVICE_COST_CENTS`, `#PIVOT_MAINTAINED_UNIFORMITY_PCT`; `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`, `#walkPivotInspection`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`.
- **Evidence class:** source-verified (no runtime probe).

## Stage note

The machine half of the seam is sound. A pivot with a low uniformity factor does *not* deliver a full pass: the delivered-depth factor falls toward the 0.5 floor and the under-watered arc is disclosed on the notice/observation, so a broken pivot cannot masquerade as a functioning applicator. The only open consequence is the missing asset value (SEAM-03).
