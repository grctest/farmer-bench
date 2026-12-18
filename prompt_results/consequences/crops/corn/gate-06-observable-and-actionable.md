# Gate 6 — Observable and actionable (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon. No runtime probe was authorized.

**Gate verdict: PARTIAL (source-verified).** Most corn failure modes disclose cause,
severity, entity ids and an enabling tool before irreversible loss, and
`noticeEnablingTool` resolves every hint against the live registry. Missing: a
harvest-window deadline for a mature stand, and any corn-specific unharvested/carry alert.
The standing-shatter alert exists but fires only at ≥5% loss.

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_storage_status`, `get_work_orders`, `get_notices`, `get_replant_advice`, `get_action_capacity`, `get_weather`, `manage_work_windows`. |
| Registration and availability predicate | Observe/observability tools are phase `'*'` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`). |
| Handler | Observation builder and status projections. |
| Engine mutation | None (read-only projections of settled state, except `scout_field` which writes a scouting record). |
| Scheduler/Night caller | `src/farmbench/engine/observe.ts#buildObservation` after the tick; Night notices written by storage/market passes. |
| Persisted state | Alerts/deadlines/notices are derived from persisted stand, lot, order and structure state; notices are persisted rows. |
| Observation/alert | See the table below. |
| Recovery action | Named per row. |
| Buyer/disposal gate | Not applicable to the read; the named sale gate is in gate 8. |
| Ledger/NAV settlement | None; advisory fields carry `settlementInput: false` where applicable. |
| Exact source symbol | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `src/farmbench/engine/observe-alerts.ts#resolveEnablingTool`. |
| Evidence class | source-verified. |

## Earliest actionable observation

| Failure | Earliest disclosure | Enabling tool | Before irreversible loss? |
|---|---|---|---|
| Late planting | `planting_window:<field>:<crop>` deadline with `lateTiers` and `replantTool` (`src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`, line 306); booking warns via `outsideCatalogWindowWarning` and frost gate | `plant_field`, `get_replant_advice` | Yes, while planting is still possible |
| Frost risk at booking | `frostGate` warning / override requirement in the plant result | `plant_field` with `frostOverride` | Yes, at booking |
| Frost damage after the fact | `crop:frost:<field>` alert at ≥20% injury | `get_field_microclimate` | Partial — after injury, before next cold night |
| Crusting / thin stand | Population-gap and crust alerts, `replantRecommended` | `get_replant_advice` | Yes, before the replant deadline (corn day 145) |
| Drought / heat at flowering | `crop:flowering_heat:<field>` alert with factor, hot days, predicted flowering day and a remedy | `get_field_status` (+ `irrigate_field` when a water system exists) | Yes, during flowering |
| Disease pressure | `crop:infection:<field>` at ≥0.5 | `get_spray_stop_status`, `spray_field` | Yes, while a spray can be booked |
| Standing past maturity | `crop:standing_shatter:<field>` at ≥5% | `harvest_field` | Partial — fires after 5% loss; no harvest-window deadline |
| Machine breakdown | `paused_operator` alert naming both `repair_machine` and `activate_work_order` | `repair_machine` | Yes |
| Wet bin | `WET_HOLDING_LIMIT` notice at the limit; `SILO_HEATING` notice with realized loss; storage risk readout with grain temperature basis | `manage_storage` | Partially — heating notice is emitted the same Night the loss is taken |
| Storage pests | `STORAGE_PEST` notice naming `manage_storage` | `manage_storage` | Yes, before sale |
| Merchandising / drydown | Weather outlook with p10/p50/p90 bands and harvest moisture readout | `get_weather`, `get_field_status` | Yes |

## Gaps

1. No `harvest_window` deadline exists for mature corn; `plantingWindowDeadlines` only
   covers unplanted fields. A mature stand is visible in field status but has no dated
   deadline row (F5).
2. The unharvested carry alert cannot fire for corn because the marker table omits it
   (`src/farmbench/engine/observe-alerts.ts`, lines 1176–1179; F2/F6).
3. The `SILO_HEATING` notice is written after the Night loss has already been applied to
   the lot, so it is disclosure with the loss, not before it. The wet-holding limit notice
   is the earlier warning.
