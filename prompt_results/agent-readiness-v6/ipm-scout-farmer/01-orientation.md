# 1. Orientation

**Stage verdict: mostly functional (source-verified).** All three reads are registered, phase-unrestricted, provider-visible, and derive from persisted state. The one material wrinkle is that `get_field_status` advertises the *action* threshold next to scouted pressure while the booking gate uses the *economic* threshold.

## Scope

`get_field_status`, `get_scouting_history`, `get_observation`; pest pressure, crop stage, scouting recency, resistance and sensor/subscription precision.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_field_status` in `observability.ts` order 1.5, phase `*`; `get_scouting_history` in `info-economy.ts` order 81.5, phase `*`; `get_observation` in `observe.ts` order 0, phase `*`. All pass `isAgentAdmitted` → `providerVisibleTools()`. | source-verified |
| Reachable | None carry `available`/`prerequisite`; all three are in `toolsForPhase('*')` and `availableToolsForState` for the opening crop state. Read tools are allowed in reflection and when bankrupt (`isReadOnlyTool`). | source-verified |
| Executed | `validateToolArgs` normalizes aliases (`field_id`→`fieldId`) then Ajv-validates the generated closed schema; `invokeTool` dispatches to the handler without mutating state. | source-verified |
| Effective | `get_field_status` reads `observe-views.ts#fieldRiskProjection`, `lastScouting`, `beneficialReleases`, `beneficialCap`; `get_observation` merges `pestObservationAlerts(state, catalog)` and `pestIncidentAdvisory` into the alert tail. | source-verified |
| Observable | Pressure, profile, action threshold, economic threshold, scouting age, `degreeDayShare`, `provisional` disclosure and `washing`-free enabling tool are all on the wire. | source-verified |
| Settled | Read-only; no ledger or state change; `stateHashBefore` reported when unchanged. | source-verified |

## Trace

- **Tool / schema.** `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`) takes `fieldId`/`field_id`, `fieldIds`/`field_ids`, `include_zones`, `cursor`, `limit`. `get_scouting_history` (`src/farmbench/tools/registry/info-economy.ts:873`) takes `fieldId`/`field`/`field_id` and optional `cursor`/`limit`. `get_observation` (`src/farmbench/tools/registry/observe.ts:328`) takes the observation options plus optional provenance.
- **Registration & availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` sorts the `observabilityToolEntries`, `infoEconomyToolEntries` and `observeToolEntries` groups; `providerVisibleTools()` = `[...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES].filter(isAgentAdmitted)`; `availableToolsForState` filters only by `available`, `prerequisite`, `LIVESTOCK_ONLY_TOOLS` and `hire_contractor` labor policy — none touch these reads. `exportToolSchemas` exports every `providerVisibleTools()` name.
- **Handler → engine mutation.** Pure reads:
  - `get_field_status` → `observe-views.ts` field projection (`lastScouting`, `resistanceRisk.sameModeResistance` from `fieldMoaResistance`, `thresholdStatus` from `pestScoutingAccumulatedPressure` + `profile.actionThreshold`).
  - `get_scouting_history` → `fieldScoutingHistory(info.scoutingHistory)` for paid visits and `field.scoutingHistory` for field walks; summaries from `summarizeScoutingHistory`.
  - `get_observation` → `src/farmbench/engine/observe.ts#buildObservation` → `observe-views.ts` tail: `...weedManagementAlerts`, `...pestObservationAlerts(state, options.catalog)`, `...pestForecastAlerts(state, options.seed)`, plus per-field `pestIncidentAdvisory` and `pestPressure`.
- **Persisted state / invariants.** Reads `field.scoutingHistory` (cap 12), `extendedSystems.infoNetwork.scoutingHistory` (per-field, cap 12 via `SCOUTING_HISTORY_LIMIT`), `field.weedResistance`, `workOrders`. No write; invariants untouched (`assertFieldChemicalState` already bounded same-mode resistance 0..1).
- **Observation / alert.** `pestObservationAlerts` emits `pest:threshold:<field>:<profile>` with `enablingTool: 'spray_field'`, `valueBasis` `catalog` or `provisional_flat_proxy`, and `settlementInput: false`. `pestPressure` publishes `economicThreshold`, `netBenefitCentsPerAcre`, `scoutingAgeDays` and `degreeDayShare`.
- **Ledger / NAV.** None (read).
- **Exact symbols.** `observability.ts#getFieldStatus`; `observe-views.ts#fieldRiskProjection`; `info-economy.ts#get_scouting_history`; `observe.ts#buildObservation`; `pests.ts#pestObservationAlerts`, `pests.ts#pestScoutingAccumulatedPressure`, `pests.ts#pestIncidentAdvisory`.

## Notes and friction

- `get_field_status` `thresholdStatus` compares scouted pressure to `profile.actionThreshold` (e.g. waterhemp 0.18) while `get_observation.pestPressure` and the booking gate use `pestTreatmentDecision().economicThreshold` (e.g. waterhemp 0.070). The two reads can disagree about "above threshold". See IPM-06.
- `get_scouting_history` returns paid visits twice — once under `fields` (info history) and once under `fieldObservations` (field history) — which doubles the payload for the same record ids (and exposes IPM-03's duplicate ids twice).
- Resistance is visible as `resistanceRisk.sameModeResistance` on `get_field_status` and in scouting output, but no per-mode breakdown is published; only the field peak. Related to IPM-04.
