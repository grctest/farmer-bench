# 01 Orientation — precision agronomy

**Stage verdict: Partially functional (source-verified).** Runtime not re-probed.

| Tool/action | Registration / availability | Handler → source | Night/scheduler | Persisted / invariants | Observation | Ledger/NAV | Evidence |
|---|---|---|---|---|---|---|---|
| `get_field_status` | `observability.ts#observabilityToolEntries`, phase `*` | Field/zone/soil/crop view; publishes weed/resistance/carryover alerts (lat crops.md) and scouting summaries | — | — | Zone ids discoverable here + `get_zone_detail` | — | source-verified |
| `get_zone_detail` | observability.ts order ~1157 | Per-zone soil/crop detail; unknown zone handling in field-work handlers (`get_zone_detail` is the discovery name in `field-work.ts` descriptions) | — | Zones ≤6 (`field-zones.ts#FIELD_ZONES_MAX`), acres tolerance 0.01 | Zone list for VRI/VRA calls | — | source-verified |
| `get_climate` | `advanced-systems.ts#advancedSystemsToolEntries` (~2346) | Climate regime read (`weather.ts#createClimateSystem` authority) | Climate system Night/tick advances regime | Persisted regime | Regime + history | — | source-verified |
| `get_advice` | `info-advice.ts#infoAdviceToolEntries` (~238) | Per-day dedupe key (`DUPLICATE_ADVICE_REQUEST`), 3-day freshness; published observation omits hidden `truth` (`info-network.ts#adviceObservation`, error band from published params only) | `advanceAdviceNight` delivers lagged signals (finance Night) | Advice reads capped/evicted (`info-state.ts`) | Freshness alerts naming `get_advice` | Zero-cost read not cash-gated; paid sources priced in catalog | source-verified (no hidden-truth leak found in published projection) |
| `get_value_of_information` | `info-value.ts#infoValueToolEntries` order 85.5, `*` | Descriptive portfolio: sensors, subscriptions, latest scouting per field/focus, `stripTrialEstimate` per trial, forecast calibration/coverage, pricing rows with enabling tools (`buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`) | — | — | Explicitly "descriptive only" | — | source-verified |
| `get_observation` | `observe.ts`; `buildObservation` | Tail merges `imageryAlerts`, `stripTrialAlerts`, pest/wildlife/soil alerts; `noticeEnablingTool` normalises hints (`observe-alerts.ts`) | Night systems mutate underlying state | — | Sensor coverage/trial confidence visible via VOI + alerts; freshness via `infoNotExpired` shared predicate | — | source-verified |
| `get_sensors` / `list_sensors` | `info-economy.ts` (get_) + `info-value.ts` alias reusing same handler (distinct registry name, `implementedTool('get_sensors')`) | Active sensors at current date | — | Expiry via `addInfoDays` lifetimes | Coverage/noise derived from records | NAV residual via `scoring.ts:237` `sensorResidualCents(kind)` | source-verified; alias is intentional, not a duplicate registration (`TOOL_BY_NAME` uniqueness) |

## Gates
- **Exposed:** `get_trial_results` + descriptive alias `get_strip_trials` share one handler (info-value.ts) — two public names, one implementation; acceptable but noted for discovery clarity.
- **Observable:** freshness is explicit (`imageryAlerts` ≤2d warning, advice 3d, soil-test turnaround fields, strip-trial `nextResultYearIndex`/deadlineDay). No path found publishing hidden pest/soil truth: scouting/imagery publish noisy values + error bands; advice band is parameter-derived (lat information-programs).
- **Recoverable:** stale imagery alert names `order_imagery`; strip-trial alert names `get_trial_results` with deadline.
