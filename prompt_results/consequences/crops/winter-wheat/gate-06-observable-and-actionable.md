# Gate 6 — Observable and actionable

**Verdict: Partial.** The underlying facts are published or publishable, but the winter-wheat-specific alerts the prompt requires (vernalization, winterkill, Fusarium window) are missing or unreachable, and one enabling-tool hint is not a tool.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `get_upcoming_obligations`, `scout_field`, `get_zone_detail`. |
| Registration and availability predicate | All read-only, phase `*` (`observability.ts` order 1.5; `observe.ts` order 0). |
| Handler | `getFieldStatus`/`getZoneDetail` (`tools/registry/observability.ts`), `buildObservation` (`engine/observe.ts`), `environmentalReadinessAlerts` (`engine/observe-alerts.ts`). |
| Engine mutation | None (read-only projections). |
| Scheduler/Night caller | Alerts are rebuilt each round from settled state. |
| Persisted state | Read-only: `vernalizationHours`, stage, `infectionPressure`, `leafWetnessHours`, `shatterPct`, lot moisture/grade/DON/sprout, `wetHoldingHours`. |
| Observation/alert | See the table below. |
| Recovery action | Named by each alert/tool where present. |
| Buyer/disposal gate | Not applicable. |
| Ledger/NAV settlement | Not applicable (advisory basis, `settlementInput: false` where labelled). |
| Exact source symbols | `vernalizationReadout`, `vernalizationSatisfied`, `cropSprayWindowAlert`, `CROP_SPRAY_WINDOWS`, `predictedHarvestMoistureFor`, `sproutDamagePctForHarvest`, `standingShatterPct`, `mycotoxinRiskIndex`. |
| Evidence class | source-verified. |

## What is disclosed

| Fact | Surface | Enabling tool | Verdict |
|---|---|---|---|
| Vernalization hours, required hours, shortfall, satisfied, basis | `get_field_status` (`observe-views.ts:743-759`; `observability.ts:1056-1073`) | `get_field_status` (the read itself) | Published, but only as a readout on request; no alert. |
| Harvest horizon 730 and year offset | `get_field_status` `HARVEST_OUTSIDE_HORIZON` (`observability.ts:1075-1090`); planting result `requiresMultiYear` | `season --days 730` (a CLI command, **not a registered tool**) | Published, but the enabling-tool field names something the agent cannot call as a tool. |
| Field sprout risk from predicted harvest moisture | `get_field_status` for `winter_wheat` (`observability.ts:1094-1111`) | `manage_harvest` | Published. |
| Fusarium/head-blight window | none for wheat: `CROP_SPRAY_WINDOWS` covers dry_bean, barley, potato only (`pests.ts:1337-1392`); `cropSprayWindowAlert` returns null for wheat | n/a | **Missing.** |
| Winterkill | no named alert; `crop:frost` fires only on persisted `frostDamagePct ≥ 0.2`, and a killed stand returns before telemetry is written (`agronomy.ts:1922-1935`) | `get_field_status` | **Partial.** The failed stage is visible on read; no alert names the cause or a recovery tool. |
| Standing shatter | `crop:standing_shatter` (`observe-alerts.ts:1380-1397`) | `harvest_field` | Fires on the whole-field stand only; zone stands never set `shatterPct` (`crop-zones.ts` has no shatter write), so the default zoned path gets no alert. |
| Infection disease pressure | `crop:infection` (`observe-alerts.ts:1398-1406`) | `get_spray_stop_status` | Published at pressure ≥ 0.5. |
| Wet bin / silo heating | `WET_HOLDING_LIMIT` (`market-system.ts:532-547`), `SILO_HEATING` (`688-700`) | `manage_storage` | Published with realized loss cents. |
| Bin entry safety | `get_bin_safety_status`, `binEntryAllowed` (`drying.ts:1863-1877`) | `manage_storage`, `assign_bin_observer` | Published and enforced. |

## Actionability assessment

- The vernalization readout tells the agent *why* the stand is stalled but offers no action beyond reading again; there is no management action that adds chill, so that is honest.
- The harvest-horizon notice gives a deadline and a horizon but its `enablingTool` is a CLI string, not a registered tool; `validateRegisteredToolReference` would classify it `UNKNOWN_TOOL` if it were routed through the alert normalizer. It is tool data, so it is not currently normalized — a text-only agent can still be misled.
- The Feekes spray window has no alert for wheat even though the harvest settlement checks `sprayedAtHead`; the only signal is the generic infection alert, which names `get_spray_stop_status` and not the head-timing deadline.
- The sprout readout is the strongest wheat-specific signal: it projects the harvest moisture and names `manage_harvest`.

## Verdict

Observable, partially actionable. Missing: the winter-wheat spray-window rule, a winterkill alert with a recovery tool, and a registered enabling tool for the horizon notice.
