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

- 0.5 h switch and 8 kph travel come from `ATTACH_SWITCH_HOURS` and
  `SWITCH_TRAVEL_KMH` (`machinery.ts:761`, `:766`, `:938-957`).
- The forks are `self_propelled` with `required_power_hp: null`
  (`equipment.json:503-505`).
- The forks are suitable only for `lift/carry`
  (`application-constraints.ts:1998`); a `grade` or `dig` job is refused with
  `WRONG_ATTACHMENT` and the suitable list (`:2028-2036`), with
  `configure_machine` as the enabling tool (`machine-capability.ts:462`).

## Stage 4 — Construction work enabled

- `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:110`).
- `applyStructureConstruction` restores condition, recomputes resale and is
  idempotent on `lastConstructWorkOrderId` (`infrastructure-assets.ts:1466-1507`),
  called from `crop-operations.ts:1542-1550`.
- The loader gate reads suitability/rating from catalog state
  (`machine-capability.ts:428-475`), not caller labels.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 3 Configuration | Fully functional | 0.5 h / 8 kph switch, self-propelled, actionable refusal |
| 4 Construction | Fully functional | real condition gain, idempotent, catalog-driven gate |
