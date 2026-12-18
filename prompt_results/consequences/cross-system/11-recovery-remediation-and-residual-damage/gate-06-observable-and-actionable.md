# Gate 6 - Observable and actionable

**Verdict: PARTIAL**

**Evidence class: source-verified** for the alert and refusal callers; committed-artifact for the provider prompt caps.

The earliest actionable observation mostly names the damage, the enabling recovery tool and, where one exists, the deadline. Two disclosures are weak: the honey-residue tool advertises a clearance input that is not honoured, and a persisted residue failure has no deadline or recovery window to disclose.

## Trace tuple

| Damage | First observation | Enabling tool | Resolves today? | Deadline / window | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Withdrawal active | herd withdrawal clocks + sale refusal | `manage_livestock action:treat` (clinical) / `inspect` | Yes - countdown in days | Withdrawal lapses by tick | `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks`, `#withdrawalCauseView`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` | source-verified |
| Clinical sickness | sale refusal `CLINICAL_SICK` | `manage_livestock action:treat` | Yes, but a treatment is required even after natural recovery (M-02) | none published | `src/farmbench/engine/livestock-health.ts#CLINICAL_SICK_REASON` | source-verified |
| Dead stock | Night notice `DEAD_STOCK_OVERDUE` | `manage_predation action=dispose` | Yes | 24-72h by condition severity | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`; `src/farmbench/engine/predation.ts` dead-stock notice pass | source-verified |
| Paused order | `paused_operator` alert names both tools | `repair_machine` + `activate_work_order` | Yes | 21-day auto-cancel | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` | source-verified |
| Paused order (weather/zone) | `work_order` alert | `activate_work_order` | Yes | 21-day cap | `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Spray residue | `manage_sprayer status`; `RESIDUE_REFUSAL` names `manage_sprayer clean` | `manage_sprayer clean` | Yes | none | `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal` | source-verified |
| Honey residue | honey sale refusal | `clear_honey_residue` | Only with persisted evidence; the declared `verified` input does nothing (L-01) | none | `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` | source-verified |
| Residue test failure | persisted result on the lot; next outlet refusal | `get_food_safety_status` | **No** - no re-test, no disposal (H-01) | none | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | source-verified |
| Wet holding | wet-bin/storage alert | `manage_storage action:dry_batch` | Yes | storage hours | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | source-verified |
| Machine repair | `repair_machine` quote data (`repairQuote`, `valueGainCents`, `netNavCents`, downtime) | `repair_machine` | Yes | readyTick downtime | `src/farmbench/tools/registry/machinery-repair.ts` | source-verified |
| Contract/insurance/lease/program deadlines | `namedDeadlines` on a 60-day horizon | contract `schedule_delivery`, `get_contract_settlement`, `settle_specialty_contract`, etc. | Yes | 60 days named; 3 days payables | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified |
| Planting window | `planting_window` deadlines | `plant_field` | Yes | final planting day | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` | source-verified |

## Provider-side observability

`src/farmbench/engine/observe.ts#buildObservation` projects fields, herds, work orders, alerts, deadlines, notices, postings and the previous day's result. `src/farmbench/providers/prompt.ts#buildDayPrompt` ranks alerts and fronts enabling tools; `#truncatePromptToFloor` keeps critical alerts with their enabling tools and publishes `droppedCriticalEnablingTools`. `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` rejects phantom hints, and `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` maps legacy names.

## Gaps

- **M-02:** the clinical hold discloses `treat`, but a naturally recovered herd still needs a treatment before it can clear.
- **M-01 / L-01:** the honey residue clearance is not colony- or date-bound, and its advertised `verified` input is ignored without an echo.
- **H-01:** a failed residue result is disclosed but not actionable - no tool can retest, dispose or clear it.
- **L-03:** wet-holding exposure is not disclosed after drying.
