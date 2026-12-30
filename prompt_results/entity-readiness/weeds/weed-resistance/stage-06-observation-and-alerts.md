# Stage 6 — Observation and alerts

Scope: verify scouting and `buildObservation` disclose current weed-tool ladder and resistance
state, the decision thresholds, and the next enabling tool so the agent can act before the
season is lost.

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| Scouting readout | `scout_field` (`field-work.ts:708`), result block `:1020-1050` | Publishes `resistance`, `resistanceLimit`, `resistanceVisiblePressure`, cost-ordered `weedLadder`, `weedLadderSource`, `advice` | source-verified | pass (advice text misleading — WR-02) |
| Field status readout | `weedRiskView` (`observability.ts:441-504`), `get_field_status` (`:508`) | `weedRisk` with seedbank, stage, carryover, resistance, 3-season projection, alerts, `advisory: true` | source-verified | pass |
| Tick field observation | `projectFieldBlocks` weed block (`observe-views.ts:5560-5593`) | `weedStage`, bounded `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl { nextEnablingTool: 'start_work_order', activationTool: 'activate_work_order' }` (omitted when stage is `large`) | source-verified | pass |
| Decision projection | `fieldDecisionProjection` (`observe-alerts.ts:3856`), `sprayResistance` `:4813-4830`, `carryover` band `:4675-4700` | `sameModeResistance`, `distinctModes`, `sameModeStreak`, `lastModeResistance`, `nextSameModeFactor`, `resistanceGate: 0.9`, `blocked`; carryover band + `daysToSafe` | source-verified | pass |
| Field risk readout | `fieldRiskProjection` (`observe-views.ts:4757-4790`) | `resistanceRisk { sameModeResistance, warn, trip }`, `thresholdStatus` vs action threshold | source-verified | partial (trip at 1.0 — WR-04) |
| Alert stream | `weedManagementAlerts` (`observe-alerts.ts:2855-2935`) merged at `observe-views.ts:7639` | `weed:<field>:seedbank` (stage ≥ medium), `weed:<field>:resistance` (≥0.5, high ≥0.9), `weed:<field>:carryover` (≥0.4); `weed_projection:` marked `forecast: true`, `settlementInput: false` | source-verified | pass |
| Alert enabling tools | `weedManagementAlerts` data | seedbank → `scout_field`; resistance → `scout_field`; carryover → `get_crop_guide` | source-verified | partial (WR-02, WR-06) |
| Thresholds disclosed | `get_crop_guide`/`scout_field` action threshold via `pestProfileForCrop` (waterhemp 0.18) + `weighted` stage bands | Agent sees stage + action threshold + expected loss | source-verified | pass |
| Mechanical stamp disclosed | none (`field.weedResistance` read only in `crop-operations.ts` and `invariants.ts`) | Only a notice at factor ≥ 0.2 | source-verified | fail (WR-03) |

## End-to-end trace (observation)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tools | `scout_field`, `get_field_status`, `get_spray_stop_status`, observation built by the runner | source-verified |
| Registration / availability | `TOOL_REGISTRY` (`registry.ts:882`); `scout_field`/`get_field_status` phase `*`; `scout_field` requires a stand (`NO_CROP`) | source-verified |
| Handler | `scout_field.invoke` (`field-work.ts:725`); `get_field_status` invoke (`observability.ts:517`); `weedRiskView` (`:441`) | source-verified |
| Mutation | `scout_field` appends one `ScoutingObservation` (cap 12); reads write nothing else | source-verified |
| Scheduler / Night | observation is built after the tick (`CANONICAL_SYSTEM_ORDER` last slot `observation`) | source-verified |
| Persisted state | field chemical state + `scoutingHistory` + `workOrders` | source-verified |
| Invariants | `assertFieldChemicalState` (`state/invariants.ts:750`) | source-verified |
| Observation / alert | the three `weed:` alerts + `weed_projection:` forecast + field `weedRisk`/`sprayResistance`/`carryover` | source-verified |
| Ledger/NAV | none on read | source-verified |

## Stage verdict

**Partially pass (source-verified).** State, thresholds and next enabling tools are disclosed on
both the scouting and observation surfaces, and the multi-season alert is correctly labelled a
forecast. Three gaps: the resistance-limit advice points to `scout_field` and to "rotate mode
of action" when neither clears the gate (WR-02), the persisted mechanical stamp is unread
(WR-03), and the observation `trip` threshold (1.0) disagrees with the gate threshold (0.9)
(WR-04); the carryover alert's `get_crop_guide` enabling tool does not disclose carryover
(WR-06).
