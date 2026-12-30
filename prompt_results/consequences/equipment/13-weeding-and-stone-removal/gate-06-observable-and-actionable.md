# Gate 6 — Observable and actionable

**Result:** Partially functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `get_field_status` (`registry/observability.ts:500+`), `get_fields`, `scout_field` (`registry/field-work.ts:708`), `get_machinery_status` (`registry/machinery.ts:645`), `get_upkeep` (`registry/finance.ts:1056`), `get_observation` |
| Availability predicate | reads are phase `'*'` |
| Handler | `weedRiskView` + `stoneLoad` projection; `scout_field`; machinery status readout |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | `buildObservationTail` merges the alerts (`observe-views.ts:7619-7650`) |
| Persisted state | the alerts are derived from `field.weedSeedbank`, `field.stoneLoad`, `field.weedResistance`, `machines[].condition/int calDays`, `state.upkeep` |
| Observation / alert | see list below |
| Recovery action | Each alert names an `enablingTool`; verified registered in `TOOL_REGISTRY` |
| Buyer / disposal gate | n/a |
| Ledger / NAV | none |
| Exact source symbols | `observe-alerts.ts#weedManagementAlerts` (2855), stone alerts (1815-1855), `registry/observability.ts:445-500` (`weedRiskView`) |
| Evidence class | `source-verified` |

## Alert inventory for the three implements

| Alert id | Severity | Trigger | Enabling tool | Deadline |
|---|---|---|---|---|
| `weed:<field>:seedbank` | medium / high | stage medium (≥0.25) / large (≥0.5) | `scout_field` | none |
| `weed_projection:<field>:seedbank` | low (forecast, `settlementInput: false`) | same | `scout_field` | none |
| `weed:<field>:resistance` | medium / high | same-mode resistance ≥ 0.5 / ≥ 0.9 | `scout_field` | none |
| `weed:<field>:carryover` | medium | herbicide carryover ≥ 0.4 | `get_crop_guide` | none |
| `crop:stone_load:<field>` | low | crop stand with `stoneLoad > stoneCeilingByCrop` (excluding potato/pumpkin) | `start_work_order` | none |
| `crop:handling_risk:<field>` | medium | potato/pumpkin × `stoneLoad > 0` | `process_harvest_lot` | none |
| `WEED_PASS_INJURY` notice | — | `weedPassTimingOutcome.injuryPct > 0` | `train_worker` / `manage_work_windows` | none |
| `WEED_RESISTANCE_STAMPED` notice | — | stamp factor ≥ 0.2 or ignored caller keys | `manage_sprayer clean` | none |
| `STONE_PICK_POOR_CONDITION` notice | — | pass on saturated (>0.85) or frozen (≤0 °C) ground | `manage_work_windows` | none |
| `WEED_TOO_LARGE_FOR_MECHANICAL` / `HOE_NON_ROW_CROP` / `ROW_SPACING_MISMATCH` / `CANOPY_CLOSED` / `WEED_PRESSURE_BELOW_THRESHOLD` (activation refusals) | — | activation gate | `spray_field` / `scout_field` (varies) | n/a |
| `machine breakdown` pause alert | — | scheduler pause (`scheduler/index.ts:1044`) | `repair_machine` + `activate_work_order` | ready tick |

Field readouts: `get_field_status` publishes `stoneLoad`, `trafficabilityReason`, `weedRisk` (seedbank, stage, carryover, resistance, 3-season projection) and `compaction`; `get_machinery_status` publishes condition, `hoursUntilService`, grounded, out-of-service, readyTick, fuel regime, calibration due/overdue kinds.

## Gaps (source-verified)

- **No alert for implement service due, calibration overdue or fouling on the three implements.** `weedManagementAlerts` covers seedbank/resistance/carryover only; `get_upkeep` is populated only by agent `defer_upkeep` calls (`finance.ts:935-1042`), so implement debt is invisible unless the agent books it (F-09).
- **No deadlines.** None of the weed/stone alerts carries `deadlineDay`, and the stone alert names `start_work_order` (order creation) rather than the prerequisite `buy_machine` / calibration (F-11).
- **Blind band.** `weedManagementAlerts` first fires at stage medium (0.25) while the pass gate opens at 0.10, and a clean-field skipped pass (0.10–0.24) produces no alert.
- **`stoneLoad` on a bare field** (`cropStand === undefined`) appears in `get_field_status` but raises no alert; stone notices only exist once a stand exists.
- **`calibrationKindsForMachine` returns `[]`**, so `get_machinery_status` publishes no calibration row to be overdue (F-02).

## Result

Partially functional: the cause and affected ids are disclosed and the recovery tool is registered, but implement-upkeep observability and deadlines are thin.
