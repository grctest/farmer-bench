# Gate 6 — Observable and actionable (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `get_notices`, `get_crop_guide`, `get_replant_advice`, `get_specialty_terms` |
| Registration / availability predicate | observe domain, phase `'*'` (field status 1.5, crop guide 7.5, replant advice 6.8) |
| Handler | `observabilityToolEntries`, `observeToolEntries` |
| Engine mutation | none (read-only projections) |
| Scheduler/Night caller | alerts rebuilt from persisted state each round |
| Persisted state | read-only |
| Observation/alert | blight spray window, handling risk, replant, plow, root holding, cure forecast, contract note, frost at booking |
| Recovery action | named in hints |
| Buyer/disposal gate | `contractSettlement` note (misleading, see F2/F3) |
| Ledger/NAV settlement | none |
| Exact source symbol | `observe-alerts.ts#cropSprayWindowAlert` caller (~1433–1451), `pests.ts#CROP_SPRAY_WINDOWS` (1351), `crop-quality.ts#potatoFieldCureForecast` (221), `observe-views.ts` (~3480–3522), `observe.ts#rootHoldingAlerts` caller (456); `enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Evidence class | source-verified |

## Earliest actionable alerts

| Risk | Alert / readout | Deadline / enabling tool | Timing |
|---|---|---|---|
| Planting deadline | `planting_window` deadline + `get_replant_advice` | `plant_field`, day from `FINAL_PLANTING_DAYS.potato` = 140 | before planting |
| Soil temperature | `cold_seedbed:<C>` warning; hard `COLD_SEEDBED_ZERO_YIELD` below 7.2 °C | `plant_field` | at booking |
| Blight | `crop:spray_window:potato:<field>` | `spray_field`, flowering − 10 … + 14, pressure ≥ 0.3 | whole-field stands only |
| Harvest window | `outside_catalog_window` warning | `harvest_field` | booking |
| Machine scope | `IMPLEMENT_INCOMPATIBLE` / `CROP_SCOPE_MISMATCH` | `configure_machine`, `buy_machine` | booking/activation |
| Cure / lot grade | `cureForecast` in field status | `harvest_field`, `store_root_crop` | while standing |
| Cellar holding | `root-holding:<lot>` alert past the 11-day catalog window; `cellarRotPct` and holding window in `cropQualityOutlook` | `sell_spot` | after window |
| Cellar frost | `ROOT_FROST_EXPOSURE` notice | `configure_root_store` | **after** the loss is booked |
| Plow | `plowRequiredAlert` | `start_work_order` (till) | next season |
| Contract | `contractSettlement` note | says `sign_forward_contract` (unregistered; real tool `sign_marketing_contract`) | standing |

## Gaps

- No alert warns of a freezing night **before** stored roots are damaged; the notice is written after `applyRootFrostExposure` has already shrunk the lot.
- No cellar-temperature alert exists before rot accrues; the holding-window alert is elapsed-time based, and `configure_root_store` is only surfaced after the fact.
- No potato harvest-window deadline alert (potato is not in the hard date-range gate, and no dedicated alert exists).
- On zoned stands no blight alert fires, because pressure is never computed (F1).
- The contract note and the `NO_CONTRACT` disposal name a phantom tool `sign_forward_contract` (F3).
- Spray-window deadline (flowering + 14) can outlive the legal label stage cutoff (flowering), so the alert may name a day on which `spray_field` refuses (F16).
