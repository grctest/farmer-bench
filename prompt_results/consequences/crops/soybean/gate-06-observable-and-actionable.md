# Gate 6 — Observable and actionable

**Verdict: Fully functional.** Every prompt-named alert family exists with a resolved `enablingTool`, except that the absence of a dated harvest-window deadline is a disclosure gap (F3) and the frost alert depends on the kill gate (F1).

Evidence class: `source-verified`.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `get_observation`, `get_field_status`, `get_inventory`, `get_crop_guide`, `get_replant_advice`, `get_apiary_quality` | `observeToolEntries`, `observabilityToolEntries` | source-verified |
| Handler | `buildObservation` projects fields, lots, alerts, deadlines | `observe.ts:5509` | source-verified |
| Engine read | `environmentalReadinessAlerts`, `storageAerationAlerts`, `namedDeadlines`, `domainObservationAlerts` | `observe-alerts.ts` | source-verified |
| Scheduler / Night | alerts recomputed each observation round; Night notices mirrored to the deadline wall | `runTick` | source-verified |
| Persisted state | driven from persisted `cropStand`, `inventory`, `fieldHistory`, `workOrders` | `FarmState` | source-verified |
| Observation / alert | See table below | `AlertObservation` | source-verified |
| Recovery action | each alert names its `enablingTool`; `noticeEnablingTool` rejects phantom tools | `enabling-tool-integrity.ts` | source-verified |
| Buyer / disposal gate | alert-driven, no gate change | — | source-verified |
| Ledger / NAV | observation-only (`settlementInput:false`), no posting | `ObservationBasis` | source-verified |

## Alerts relevant to soybean

| Condition | Alert id | enablingTool | Evidence |
|---|---|---|---|
| Below-replant stand | `crop:replant:<field>` | `get_replant_advice` | source-verified |
| Crusting loss ≥10% | `crop:crust:<field>` | `get_replant_advice` | source-verified |
| Emerged <90% target | `crop:population_gap:<field>` | `get_replant_advice` | source-verified |
| Hail damage ≥20% | `crop:hail:<field>` | `get_field_microclimate` | source-verified |
| Frost injury ≥20% | `crop:frost:<field>` | `get_field_microclimate` | source-verified |
| Flowering heat days | `crop:flowering_heat:<field>` | `get_field_status` | source-verified |
| Standing shatter ≥5% | `crop:standing_shatter:<field>` | `harvest_field` | source-verified |
| Infection pressure ≥0.5 | `crop:infection:<field>` | `get_spray_stop_status` | source-verified |
| Bloom spray + hives | bloom-hive risk | `get_bee_spray_status` / `spray_field` | source-verified |
| Aeration opportunity | `storage:aeration:<lot>` | `manage_storage` | source-verified |
| Wet holding / silo heating | grain risk readout in `observe-views-slices.ts` | `manage_storage` | source-verified |
| Unharvested carry-over | `field:unharvested:<field>:<crop>` | `get_field_status` | missing for soybean (F2) |

## Checkpoints and gaps

- Every published alert id has a resolving `enablingTool` (the integrity pass rejects unknown names).
- `predictHarvestMoistureFor` (w3 read tools) gives a seven-day harvest-moisture estimate from grain-handling profiles, so drydown is actionable before cutting.
- Range alerts disclose cause, severity, field/lot ids and deadline; `crop:standing_shatter` names `harvest_field`.
- **Gap F3:** there is no `harvest_window:<field>:soybean` deadline row in `namedDeadlines`; the soybean stand is only warned once shatter reaches ≥5% (≈13 days past maturity). A Sep 25–Nov 15 window exists in the catalog but is not surfaced as a deadline for soybean because `harvestWindowBlock` gates only dry_bean/sugar_beet/year-offset windows.

## Positive / negative checks

- **Positive:** a mature uneaten stand produces `crop:standing_shatter` naming `harvest_field`; a wet stored lot produces `storage:aeration` naming `manage_storage`.
- **Negative:** a harvested or terminated stand emits none of these; an alert with an unregistered tool is filtered by `noticeEnablingTool`.
