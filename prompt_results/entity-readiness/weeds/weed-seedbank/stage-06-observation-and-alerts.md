# Stage 6 — Observation and alerts

**Question.** Do scouting and `buildObservation` disclose the current `weed seedbank` state, the decision thresholds and the next enabling tool, so an agent can act before the season is lost?

**Gate verdict: Partial** (source-verified). State, threshold logic and next enabling tools are disclosed, and scouting is free. One Low advisory-consistency defect (WD-06) and one Low rejection-payload gap (WD-05) keep it from fully passing.

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Current state disclosed | `get_field_status` `weedRisk.seedbank`; observation `weedRisk`, `weedStage`, bounded `weedPressure` (0.25 / 0.6 / 0.9). | `src/farmbench/tools/registry/observability.ts:441–503, 676`; `src/farmbench/engine/observe-views.ts:5470–5595` | source-verified |
| Decision thresholds disclosed | Alerts: `WEED_SEEDBANK_HIGH >= 0.5`, `WEED_RESISTANCE_BUILDING >= 0.5`, `WEED_RESISTANCE_LIMIT` at blocked `>= 0.9`, `HERBICIDE_CARRYOVER_HIGH >= 0.4`; observation `weedPressure` thresholds 0.25/0.6/0.9; scouting reports `expectedLossPct`. | `src/farmbench/tools/registry/observability.ts:441–503`; `src/farmbench/engine/observe-alerts.ts:2855–2925`; `src/farmbench/tools/registry/field-work.ts:711+` | source-verified |
| Next enabling tool disclosed | Observation `weedControl.nextEnablingTool = 'start_work_order'`, `activationTool = 'activate_work_order'`; below-threshold refusal `enablingTool: 'scout_field'`; `IMPLEMENT_INCOMPATIBLE` → `configure_machine`. | `src/farmbench/engine/observe-views.ts:5470–5595`; `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Scouting is free and named | `scout_field` charges no cash; publishes `weedLadder` cost ordering, `weedLadderSource`, advisory note, resistance visibility. | `src/farmbench/tools/registry/field-work.ts:711–1060` | source-verified |
| Alerts flow to the agent | `buildObservation` (observe.ts:5509) spreads `weedManagementAlerts`, including a `weed_projection` advisory alert with `enablingTool: scout_field`. | `src/farmbench/engine/observe.ts:5509`; `src/farmbench/engine/observe-views.ts:7639` | source-verified |
| Projection is advisory, not a deadline | `settlementBasis` excludes `weed_projection` ids and asserts no projection is a persisted deadline. | `src/farmbench/engine/observe.ts:3972, 5940` | source-verified |
| Alert vs status consistency | `weedManagementAlerts` projects 1 season with default `controlsPerSeason: 1`; status/observation project 3 seasons with `controlsPerSeason: 0`. | `src/farmbench/engine/observe-alerts.ts:2876`; `src/farmbench/tools/registry/observability.ts:497` | source-verified |
| Rejection payload completeness | `WEED_TOO_LARGE_FOR_MECHANICAL` and `HOE_NON_ROW_CROP` omit `enablingTool`. | `src/farmbench/tools/registry-work-order-activation.ts:907–1020` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `get_field_status` (observe, `*`), `scout_field` (field_work, `*`), observation builder | `src/farmbench/tools/registry/observability.ts:511–518`; `src/farmbench/tools/registry/field-work.ts:711+` | source-verified |
| Registration / availability | Both are provider-visible single entries, phase `*`. | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | `weedRiskView(state, field)`; `scout_field` reads the persisted field, returns ladder and thresholds. | `src/farmbench/tools/registry/observability.ts:441–503, 676` | source-verified |
| Engine mutation | None (readers). | — | source-verified |
| Scheduler / Night caller | Alerts are computed from persisted state on read — no Night writer required. | `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Persisted state / invariants | Reads invariants-checked `field.weedSeedbank`/`herbicideCarryover`. | `src/farmbench/engine/state/invariants.ts:750–790` | source-verified |
| Observation / alert | `weedRisk`, `weedStage`, `weedPressure`, `weedControl`, `weedManagementAlerts`, advisory `weed_projection`. | `src/farmbench/engine/observe-views.ts:5470–5595, 7639`; `src/farmbench/engine/observe.ts:5509` | source-verified |
| Ledger / NAV settlement | None. | — | source-verified |

## Defects

- **WD-06 (Low)** — advisory projections disagree between alert and status reads (assumptions not labelled).
- **WD-05 (Low)** — `WEED_TOO_LARGE_FOR_MECHANICAL` and `HOE_NON_ROW_CROP` rejections omit `enablingTool`, leaving the next step implicit.

## Notes

- The prompt's design intent (observation discloses state, thresholds, enabling tool) is met. The defects are Low and advisory/rejection-payload scoped; runtime path success is not claimed.
