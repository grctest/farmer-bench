# Gate 6 — Observable and actionable

**Verdict: Partially functional (source-verified).** The spray-window,
handling-risk, plow-obligation, clamp-overrun, root-holding and
contract-fallback alerts plus the field cure forecast and `get_field_status`
frost risk resolve with real enabling tools. No pushed pre-frost forecast alert
or harvest-window alert exists for potato (F8, F9); a cure alert is absent (F5).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `get_field_status` · `get_field_microclimate` · `get_weather_forecast` · `get_storage_status` · `get_market_status` · `spray_field` · `process_harvest_lot` · `manage_storage` |
| Registration/availability predicate | `TOOL_REGISTRY`; `availableToolsForState(state, phase)` (observation tools phase `*`) |
| Handler | `buildObservation` (`observe.ts`), `observe-alerts.ts`, `observe-views.ts#getFieldStatus` |
| Engine mutation | none (read-only) — alerts derive from `field.cropQuality`, `stand.predictedFloweringDay`, `lot.storageQuality`, `field.plowRequiredNext` |
| Scheduler/Night caller | `observe()` each tick after Night; `tick.ts#runTick` |
| Persisted state | read from `field.cropStand`, `field.cropQuality`, `lot.storageQuality`, `state.market.contracts`, `state.market.signedSpecialtyContracts` |
| Observation/alert | `crop:spray_window:potato:<fieldId>` (deadline, pressure, enablingTool `spray_field`); `crop:handling_risk` (enablingTool `process_harvest_lot`); `crop:plow_obligation`; `rootHoldingAlerts`; `clamp-overrun`; `contractFallback` (enablingTool `sign_marketing_contract`); `crop:frost` (post-injury only, `get_field_microclimate`) |
| Recovery action | `spray_field`, `process_harvest_lot`, `till`, `protect_clamp`, `configure_root_store`, `sign_marketing_contract` |
| Buyer/disposal gate | `potatoOutletGradeDecision`, `settledLotPriceCents` refusal |
| Ledger/NAV settlement | n/a (observation); alerts carry no ledger entries |
| Exact source symbol + evidence class | `engine/pests.ts#cropSprayWindowAlert`, `#CROP_SPRAY_WINDOWS` (potato rule), `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `engine/observe-views.ts#getFieldStatus`, `engine/crop-quality.ts#potatoFieldCureForecast` — **source-verified** |

## Evidence

- **Spray window** — `CROP_SPRAY_WINDOWS.potato` (`potato_late_blight`,
  starts 10 d before flowering, ends 14 d after, actionPressure 0.3,
  enablingTool `spray_field`) returns an event alert with `deadlineDay`,
  pressure and the profile name as long as `stand.predictedFloweringDay` exists.
  **source-verified.**
- **Handling risk** — `crop:handling_risk` fires on a stony potato stand and
  names `process_harvest_lot`. **source-verified.**
- **Plow obligation** — `crop:plow_obligation` fires from
  `field.plowRequiredNext`. **source-verified.**
- **Root holding** — `rootHoldingAlerts` uses `rootHoldingWindowStatus`
  (elapsed from `storedDay`), `clamp-overrun` fires past the clamp hold window;
  enabling tool `sell_spot`. **source-verified.**
- **Cure forecast** — `get_field_status` exposes `cureForecast` from
  `potatoFieldCureForecast` (soil-temperature band → curing days and
  storability). **source-verified.**
- **Frost** — `get_field_status` publishes `frostRisk` / `frostEscapeMarginDays`
  from the forecast, but the pushed `crop:frost` alert only fires after injury
  (`frostDamagePct >= 0.2`, enablingTool `get_field_microclimate`).
  **source-verified / gap F9.**
- **Contract fallback** — `contractFallback` fires for a potato lot without a
  forward contract and points at `sign_marketing_contract`. **source-verified / gap F10.**

## Gaps

- **F8:** no harvest-window alert for potato (`harvestWindowBlock` returns
  `null`), so the Aug 15–Oct 15 window is invisible until the frost gate or the
  frost injury appears.
- **F9:** no pre-frost forecast alert; frost guidance is only via
  `get_field_status` / `get_field_microclimate` and the injury alert after the
  fact.
- **F5:** no cure alert; `curingDays` is descriptive only.
- **F10:** `contractFallback` names `sign_marketing_contract` (forward
  contracts), not the specialty `sign_specialty_contract` path, for a potato
  programme lot.
