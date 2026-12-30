# Gate 6 — Observable and actionable

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

Frost, head-rot, bird, flowering-heat, standing-shatter, pollination and
silo-heating signals are published with an `enablingTool` that resolves. Two
gaps: there is no sunflower harvest-deadline alert, and the late-planting
deadline is only reachable through the finance obligation list / a call-time
warning.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `get_observation`, `get_field_status`, `get_upcoming_obligations`, `get_replant_advice`, `manage_work_windows`. |
| Registration & availability predicate | `observeToolEntries` (order 0), `observabilityToolEntries` (`get_field_status` 1.5), `financeToolEntries` (`get_upcoming_obligations`). |
| Handler | `engine/observe.ts#buildObservation`; `observe-alerts.ts#environmentalReadinessAlerts` etc. |
| Engine mutation | Read-only (observation); `plantingWindowDeadlines` read-only. |
| Scheduler / Night caller | `tick.ts` builds observation each tick; Night seller notices. |
| Persisted state | `state.notices` (`SILO_HEATING`, `WET_HOLDING_LIMIT`, `TILE_BLOWOUT`), `field.cropStand` alert fields, `film` projection. |
| Observation / alert | See table below. |
| Recovery action | each alert carries `enablingTool` |
| Buyer / disposal gate | n/a |
| Ledger / NAV | n/a (observation is non-settlement; `fieldDecisionProjection` marks `settlementInput: false`) |
| Source symbols | `observe-alerts.ts:1669` (head_rot), `:1716` (bird_damage), `:1598` (`crop:frost`), `:1645` (`standing_shatter`), `:1630` (`flowering_heat`), `:1689` (`cropSprayWindowAlert`), `:4457` (`wildlifeObservation.birdExposure`); `market-system.ts:711` (`SILO_HEATING`); `work-order-planning.ts#plantingWindowDeadlines`. |
| Evidence class | source-verified |

## Alerts

| Failure | First alert | Details | `enablingTool` |
|---|---|---|---|
| Late planting window | `planting_window:<field>:<crop>` in `get_upcoming_obligations` (`planningDeadlines`), plus `outside_catalog_window` warning on `plant_field`; no observation alert | `dueDay`, `daysUntil`, `lateTiers`, `replantTool: get_replant_advice` | `plant_field` |
| Frost | `crop:frost:<field>` when `frostDamagePct ≥ 0.2` | percent injury | `get_field_microclimate` |
| Head rot | `crop:head_rot:<field>` when `infectionPressure ≥ 0.3` and `sclerotiniaDiseasePressure > 0` | pressure %, severity high ≥ 0.5 | `spray_field` |
| Sclerotinia spray window | `cropSprayWindowAlert` for sunflower (`CROP_SPRAY_WINDOWS.sunflower` exists, 7 d before/10 d after flowering) | pressure, deadline | `spray_field` |
| Pollination | `fieldDecisionProjection`: `pollination` (factor/shortfallPct) during flowering; `pollinationPlan` (hivesShort) before flowering | required hives/acre, predictedFloweringDay | `manage_bees` / `spray_field` |
| Bird risk | `crop:bird_damage:<field>` when mature & ≥5%; `wildlifeObservation.birdExposure` block | damage%, max%, exposure start, band | `harvest_field` (if netting remaining) or `install_wildlife_control` |
| Self-heating bin | `SILO_HEATING` notice from Night pass when oilseed thresholds crossed | loss bu, realized cents | `manage_storage` |
| Wet holding limit | `WET_HOLDING_LIMIT` notice (`market-system.ts:560`) | limit hours | `manage_storage` via `NOTICE_TOOL_BY_CODE` + `noticeEnablingTool` (raw notice has no field) |

## Gaps

- No alert for a mature sunflower stand whose catalog harvest window ends.
  `harvestWindowBlock` skips sunflower (`harvest-gates.ts`), so there is no
  `OUTSIDE_HARVEST_WINDOW` refusal and no deadline alert; `get_field_status`
  publishes `harvestWindow` dates only.
- `cropSprayWindowAlert` for sunflower reads raw `stand.infectionPressure`
  (`observe-alerts.ts:1693`) rather than `sclerotiniaDiseasePressure`, so the
  window alert can fire at a different threshold than the head-rot alert and
  harvest settlement. Finding F10.
- The raw `WET_HOLDING_LIMIT` notice in `market-system.ts` omits `enablingTool`,
  but the observation projection resolves it to `manage_storage` through
  `noticeEnablingTool`; see Finding F11 (resolved at observation).
