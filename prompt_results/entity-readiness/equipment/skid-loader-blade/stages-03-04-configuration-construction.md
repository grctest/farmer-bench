# Stages 3–4: configuration/mount and construction work enabled

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 3 configuration | Stage 4 construction |
|---|---|---|
| Public tool/action | `configure_machine` (`machinery-configure.ts:37`) | `start_work_order` / `activate_work_order` |
| Registration & availability | machine delivered, attachment in fleet | construct order with loader |
| Handler | `checkMachineConfigure` (`machinery.ts:832`) | `machineCapabilityVerdict` (`machine-capability.ts:111`) |
| Engine mutation | stamps attachment, switch hours/km | `applyStructureConstruction` |
| Scheduler/Night | activation binds machine | `applyFieldOperationCompletion` (`crop-operations.ts:1533`) |
| Persisted state | `machine.configure` | `structure.lastConstructWorkOrderId` |
| Observation/alert | configure status | `STRUCTURE_CONSTRUCTED` notice |
| Ledger/NAV | switch cost/hours | resale uplift recomputed |
| Exact symbol | `ATTACH_SWITCH_HOURS` `machinery.ts:761`, `SWITCH_TRAVEL_KMH` `:766` | `CONSTRUCT_CONDITION_GAIN_PCT` `infrastructure-assets.ts:110` |
| Evidence class | source-verified | source-verified |

## Stage 3 — Configuration and mount

- `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` are applied by
  `checkMachineConfigure` (`machinery.ts:761`, `:766`, `:938-957`).
- The blade is `self_propelled` with `required_power_hp: null`
  (`equipment.json:474-476`), so no separate power unit is required.
- The blade is suitable only for `grade`
  (`application-constraints.ts:1997`). A `dig`/`lift`/`carry` job is refused
  with `WRONG_ATTACHMENT` and the suitable list in the detail
  (`:2028-2036`); `machineCapabilityVerdict` names `configure_machine`
  (`machine-capability.ts:462`).

## Stage 4 — Construction work enabled

- `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:110`).
- `applyStructureConstruction` restores condition, recomputes resale and is
  idempotent on `lastConstructWorkOrderId` (`infrastructure-assets.ts:1466-1507`),
  called from `crop-operations.ts:1542-1550`.
- The loader gate reads suitability and rating from catalog state
  (`machine-capability.ts:428-475`), so a caller label cannot make the blade
  dig.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 3 Configuration | Fully functional | 0.5 h / 8 kph switch, self-propelled, actionable refusal |
| 4 Construction | Fully functional | real condition gain, idempotent, catalog-driven gate |
