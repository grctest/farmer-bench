# 11 — Failure modes and recovery

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Failure matrix

| Failure | Code | Enabling tool / recovery | Non-destructive? | Class |
|---|---|---|---|---|
| T2 gating denial | `TIER_NOT_QUALIFIED` (with `enablingTool: manage_workforce`, `action: certify`, `certification: equipment_training`) | certify equipment_training then re-order | yes — state unchanged | source-verified |
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (reason: `implement needs 150 hp but the power unit offers <N> hp`) | bind a ≥150 hp tractor | yes | source-verified |
| Untrafficable field | `FIELD_NOT_TRAFFICABLE` (+ `soilTrafficabilityReason`) | wait/advance or `trafficOverride` | yes | source-verified |
| Frozen field | order pauses; `advance_one_day` / `resume_work_order` | wait for a thaw | yes | source-verified |
| Empty seed supply | `SEED_INVENTORY_SHORTFALL` | `order_input` (buy/assign seed) | order stays queued | source-verified |
| Overdue calibration | `PLANTER_UNCALIBRATED` | `calibrate_equipment` | yes | source-verified |
| Grounded planter | `MACHINE_GROUNDED` | `repair_machine` | yes | source-verified |
| Mid-window breakdown | order pauses with `readyTick`; unworked acres remain | `repair_machine` / resume | partial work persisted | source-verified |
| Failed cold start | `coldStartFailureRisk = 0.25` | headline/repair path | exposure loss capped | source-verified |
| Rejected repair | `ALREADY_SETTLED` / `INSUFFICIENT_SKILL` / cash guard | fix and retry | nothing posted | source-verified |
| Failed auction | failed-sale result + 7,500 c relist | `relist_machine_auction` | one fee | source-verified |

## Recovery behaviour

- `buildObservation` maps each machine alert to its enabling tool
  (`PLANTER_UNCALIBRATED`→`calibrate_equipment`, `MACHINE_GROUNDED`→
  `repair_machine`, `SERVICE_DUE`→`schedule_maintenance`,
  `MACHINE_COLD_EXPOSURE`→`lay_up_machine`).
- Retrying a paused planting order re-runs the activation verdict and rebinds
  tractor/seed/operator; seed is consumed once and ledger posts use once keys, so
  a retry cannot double-charge or double-plant.
- No rejected order creates a stand or cash (all guard returns are pre-mutation).

## Finding

- **F-P16-07** (Low) — underpowered and capability-mismatched tractors both
  surface `IMPLEMENT_INCOMPATIBLE`; only the `reason` string distinguishes them.

## Verdict rationale

Every prompt-named failure path has a specific code, a non-destructive return and
a documented recovery tool; the only nit is the shared error code.
