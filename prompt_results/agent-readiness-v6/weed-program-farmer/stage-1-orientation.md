# Stage 1 — Orientation

**Scope:** `get_field_status`, `scout_field`, `scout_field_visit focus=weed`,
and `get_scouting_history`; verify seedbank, carryover, spray history,
resistance, crop stage, and scouting precision are visible before another pass.

**Stage result (static):** wired and observable in source. Not runtime-probed.
Two observation gaps noted (F-41-1, F-41-2).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed — `get_field_status` | `observe` domain, order 1.5, phase `*`; args `field_ids`/`fieldIds`/`fieldId`/`include_zones`/`cursor`/`limit` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `getFieldStatus` | source-verified |
| Exposed — `scout_field` | `field_work` domain, order 17.5, phase `*`; args `fieldId`/`field_id`, `zoneId`/`zone_id` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Exposed — `scout_field_visit` | `observe` domain, order 81, phase `*`; args `fieldId`, `focus` enum `pest|weed|nutrient|moisture|stand` | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | source-verified |
| Exposed — `get_scouting_history` | `observe` domain, order 81.5, phase `*`; args `fieldId`, `cursor`, `limit` | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | source-verified |
| Reachable | all four are phase `*`, no domain prerequisite, no placeholder/gate; admitted by `providerVisibleTools` and `availableToolsForState` | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#availableToolsForState`, `#isAgentAdmitted` | source-verified |
| Executed — schema | alias keys present in `TOOL_ARG_KEYS_BY_NAME` for all four tools | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Engine mutation — status | read-only; calls `weedRiskView` and `fieldWaterBudgetView` | `weedRiskView` in `observability.ts` | source-verified |
| Engine mutation — scout | free walk writes `field.scoutingHistory` (capped at 12) and, when zoned, stamps `zone.lastScouted*`, `pestLevel`, `diseaseLevel`; no ledger | `field-work.ts` `scout_field` invoke; `scoutingVisibleResistance`, `sprayResistanceDecision` | source-verified |
| Engine mutation — visit | `payCash(scoutingCostCents)` + owner hours; appends a noisy `ScoutingRecord` to `info.scoutingHistory` and `field.scoutingHistory`, writes `treatment` from `pestTreatmentDecision` | `info-economy.ts` `scout_field_visit` invoke; `src/farmbench/engine/scouting.ts#createScoutingRecord` | source-verified |
| Scheduler/Night caller | none; orientation reads are synchronous | — | source-verified |
| Persisted state | `field.weedSeedbank`, `field.herbicideCarryover`, `field.cropStand.stage`, `field.scoutingHistory`, `field.sprayRateByProduct` | `src/farmbench/engine/state/field-state.ts` | source-verified |
| Invariants | `assertFieldChemicalState` bounds seedbank/carryover/resistance and the weed-resistance stamp | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` | source-verified |
| Observation/alert | `get_field_status` publishes `weedRisk` (seedbank, stage, carryover, resistance, 3-season projection, alerts); `buildObservation` publishes `weedRisk`, `fieldDecisionProjection` (spray resistance, last mode, next same-mode factor), and `weedManagementAlerts` | `observability.ts#weedRiskView`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts`; `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` | source-verified |
| Ledger/NAV | status/scout reads post nothing; `scout_field_visit` debits cash only | `payCash` | source-verified |
| Enabling tools | `spray_field` refuses with `ENABLING_TOOL_REQUIRED` tag `SCOUT_REQUIRED` / `enablingTools: [scout_field, scout_field_visit]` when scouting is applicable and absent/stale | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |

## Trace notes

- **What the agent sees before a pass.** `get_field_status` emits for every
  field: `weedRisk.seedbank`, `weedRisk.stage` (`weedStageFromSeedbank`),
  `weedRisk.carryover`, `weedRisk.resistance` (peak same-mode spray resistance
  from `sprayResistanceDecision`), `weedRisk.projection` and actionable
  `weedRisk.alerts` (`WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`,
  `WEED_RESISTANCE_LIMIT`, `HERBICIDE_CARRYOVER_HIGH`).
- **Scouting precision.** `scout_field` computes `noiseMultiplier` from
  sensors/subscriptions and reports it alongside `weeds`, `insects`, `disease`,
  `expectedLossPct`, `resistance`, `resistanceLimit`,
  `resistanceVisiblePressure`, `weedLadder` (cost-ordered), and a `weedLadderNote`
  saying scouting books no work. `scout_field_visit focus=weed` returns a noisy
  `record` containing `weedPressure` and `weedSeedbank` and a `treatment`
  decision (profile id, economic threshold, treat flag).
- **History bounds.** `field.scoutingHistory` is capped at 12 entries; paid
  visits live in `info.scoutingHistory` and are bounded by the scouting history
  helpers (`get_scouting_history` accepts cursor/limit paging).

## Gaps

- F-41-1: the persisted mechanical-resistance stamp (`field.weedResistance`) is
  **not** published by `weedRiskView` or the observation `weedRisk` block.
- F-41-2: `weedRisk.projection` is an uncontrol-aware forecast (callers pass
  `controlsPerSeason: 0`).

---

## Post-remediation note (2026-12-31)

F-41-1 and F-41-2 are implemented (2026-12-31): `get_field_status`, the observation field view and `scout_field` now publish `mechanicalResistance`, and `weedRisk.projectionBasis` publishes the assumed escapes/controls.
